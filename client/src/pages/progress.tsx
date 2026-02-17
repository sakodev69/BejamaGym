import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Scale, TrendingDown, TrendingUp, Ruler, Plus, Calendar, Target, ChevronDown, ChevronUp, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { getBodyMeasurements, createBodyMeasurement, type BodyMeasurement } from "@/lib/api";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as const }
  }
};

interface MeasurementForm {
  date: string;
  weight: string;
  bodyFat: string;
  chest: string;
  waist: string;
  hips: string;
  arms: string;
  thighs: string;
  notes: string;
}

function WeightChart({ measurements }: { measurements: BodyMeasurement[] }) {
  const weightData = measurements
    .filter(m => m.weight != null)
    .slice(-10)
    .reverse();

  if (weightData.length === 0) {
    return (
      <div data-testid="chart-empty" className="h-48 flex items-center justify-center text-slate-400">
        <p>No weight data to display</p>
      </div>
    );
  }

  const weights = weightData.map(m => m.weight as number);
  const maxWeight = Math.max(...weights);
  const minWeight = Math.min(...weights);
  const range = maxWeight - minWeight || 1;

  return (
    <div data-testid="weight-chart" className="h-48 flex items-end gap-2 px-4">
      {weightData.map((measurement, index) => {
        const height = ((measurement.weight as number) - minWeight) / range * 100 + 20;
        const isLatest = index === weightData.length - 1;
        
        return (
          <motion.div
            key={measurement.id}
            initial={{ height: 0 }}
            animate={{ height: `${height}%` }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
            className="flex-1 flex flex-col items-center gap-1"
          >
            <div
              data-testid={`chart-bar-${measurement.id}`}
              className={`w-full rounded-t-lg ${isLatest ? 'bg-gradient-to-t from-[#8B5CF6] to-[#3B82F6]' : 'bg-slate-200'}`}
              style={{ height: '100%' }}
            />
            <span className="text-xs text-slate-500 font-medium">
              {measurement.weight}کگم
            </span>
            <span className="text-xs text-slate-400">
              {format(new Date(measurement.date), "M/d")}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

export default function ProgressPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<MeasurementForm>({
    date: format(new Date(), "yyyy-MM-dd"),
    weight: "",
    bodyFat: "",
    chest: "",
    waist: "",
    hips: "",
    arms: "",
    thighs: "",
    notes: ""
  });

  const [expandedMeasurements, setExpandedMeasurements] = useState<Set<string>>(new Set());

  const memberId = user?.id;

  const { data: measurements = [], isLoading } = useQuery({
    queryKey: ["bodyMeasurements", memberId],
    queryFn: () => getBodyMeasurements(memberId!),
    enabled: !!memberId
  });

  const createMutation = useMutation({
    mutationFn: createBodyMeasurement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bodyMeasurements", memberId] });
      resetForm();
      toast({
        title: "تۆمارکردن سەرکەوتوو بوو! 📊",
        description: "پێوانەی جەستەت پاشەکەوت کرا.",
        className: "bg-green-600 text-white border-none"
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "هەڵە",
        description: "تۆمارکردن سەرکەوتوو نەبوو. تکایە دووبارە هەوڵ بدەرەوە."
      });
    }
  });

  const resetForm = () => {
    setFormData({
      date: format(new Date(), "yyyy-MM-dd"),
      weight: "",
      bodyFat: "",
      chest: "",
      waist: "",
      hips: "",
      arms: "",
      thighs: "",
      notes: ""
    });
  };

  const handleInputChange = (field: keyof MeasurementForm, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) return;

    createMutation.mutate({
      memberId,
      date: formData.date,
      weight: formData.weight ? parseFloat(formData.weight) : undefined,
      bodyFat: formData.bodyFat ? parseFloat(formData.bodyFat) : undefined,
      chest: formData.chest ? parseFloat(formData.chest) : undefined,
      waist: formData.waist ? parseFloat(formData.waist) : undefined,
      hips: formData.hips ? parseFloat(formData.hips) : undefined,
      arms: formData.arms ? parseFloat(formData.arms) : undefined,
      thighs: formData.thighs ? parseFloat(formData.thighs) : undefined,
      notes: formData.notes || undefined
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedMeasurements(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const sortedMeasurements = [...measurements].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const latestMeasurement = sortedMeasurements[0];
  const firstMeasurement = sortedMeasurements[sortedMeasurements.length - 1];

  const getChange = (current: number | null | undefined, first: number | null | undefined) => {
    if (current == null || first == null) return null;
    return current - first;
  };

  const weightChange = latestMeasurement && firstMeasurement 
    ? getChange(latestMeasurement.weight, firstMeasurement.weight) 
    : null;
  
  const bodyFatChange = latestMeasurement && firstMeasurement
    ? getChange(latestMeasurement.bodyFat, firstMeasurement.bodyFat)
    : null;

  const waistChange = latestMeasurement && firstMeasurement
    ? getChange(latestMeasurement.waist, firstMeasurement.waist)
    : null;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">تکایە بچۆ ژوورەوە بۆ بینینی بەرەوپێشچوونەکانت.</p>
      </div>
    );
  }

  return (
    <motion.div
      className="min-h-screen bg-slate-50/50 pb-8 space-y-6"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <motion.header variants={cardVariants} className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] rounded-2xl">
            <Activity className="h-7 w-7 text-white" />
          </div>
          <h1 data-testid="text-page-title" className="text-3xl md:text-4xl font-bold text-slate-800">
            بەرەوپێشچوونی جەستە
          </h1>
        </div>
      </motion.header>

      <motion.div variants={cardVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card data-testid="card-current-weight" className="rounded-2xl border-none shadow-md bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">کێشی ئێستا</p>
                <p data-testid="text-current-weight" className="text-3xl font-bold text-slate-800">
                  {latestMeasurement?.weight != null ? `${latestMeasurement.weight} کگم` : "—"}
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-xl">
                <Scale className="h-6 w-6 text-[#8B5CF6]" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-weight-change" className="rounded-2xl border-none shadow-md bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">گۆڕانی کێش</p>
                <p 
                  data-testid="text-weight-change" 
                  className={`text-3xl font-bold ${
                    weightChange == null ? 'text-slate-800' : 
                    weightChange < 0 ? 'text-green-600' : 
                    weightChange > 0 ? 'text-red-500' : 'text-slate-800'
                  }`}
                >
                  {weightChange != null ? `${weightChange > 0 ? '+' : ''}${weightChange.toFixed(1)} کگم` : "—"}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${
                weightChange == null ? 'bg-slate-100' :
                weightChange < 0 ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {weightChange != null && weightChange < 0 ? (
                  <TrendingDown className="h-6 w-6 text-green-600" />
                ) : (
                  <TrendingUp className={`h-6 w-6 ${weightChange != null && weightChange > 0 ? 'text-red-500' : 'text-slate-400'}`} />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-bodyfat-change" className="rounded-2xl border-none shadow-md bg-white">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 mb-1">گۆڕانی چەوری</p>
                <p 
                  data-testid="text-bodyfat-change" 
                  className={`text-3xl font-bold ${
                    bodyFatChange == null ? 'text-slate-800' : 
                    bodyFatChange < 0 ? 'text-green-600' : 
                    bodyFatChange > 0 ? 'text-red-500' : 'text-slate-800'
                  }`}
                >
                  {bodyFatChange != null ? `${bodyFatChange > 0 ? '+' : ''}${bodyFatChange.toFixed(1)}%` : "—"}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${
                bodyFatChange == null ? 'bg-slate-100' :
                bodyFatChange < 0 ? 'bg-green-100' : 'bg-red-100'
              }`}>
                <Target className={`h-6 w-6 ${
                  bodyFatChange == null ? 'text-slate-400' :
                  bodyFatChange < 0 ? 'text-green-600' : 'text-red-500'
                }`} />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-weight-trend"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <TrendingUp className="h-5 w-5 text-[#8B5CF6]" />
              ڕەوتی کێش
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WeightChart measurements={sortedMeasurements} />
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-log-measurement"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden floating-card animated-border"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <Plus className="h-5 w-5 text-[#8B5CF6]" />
              تۆمارکردنی پێوانە
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    بەروار *
                  </label>
                  <Input
                    data-testid="input-date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange("date", e.target.value)}
                    className="rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    کێش (کگم)
                  </label>
                  <Input
                    data-testid="input-weight"
                    type="number"
                    placeholder="نموونە: 75.5"
                    value={formData.weight}
                    onChange={(e) => handleInputChange("weight", e.target.value)}
                    className="rounded-xl"
                    min="0"
                    step="0.1"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ڕێژەی چەوری (%)
                  </label>
                  <Input
                    data-testid="input-bodyfat"
                    type="number"
                    placeholder="نموونە: 18.5"
                    value={formData.bodyFat}
                    onChange={(e) => handleInputChange("bodyFat", e.target.value)}
                    className="rounded-xl"
                    min="0"
                    max="100"
                    step="0.1"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-[#8B5CF6]" />
                  پێوانەکانی جەستە (سم) - ئارەزوومەندانە
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      سنگ
                    </label>
                    <Input
                      data-testid="input-chest"
                      type="number"
                      placeholder="سم"
                      value={formData.chest}
                      onChange={(e) => handleInputChange("chest", e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      کەمەر
                    </label>
                    <Input
                      data-testid="input-waist"
                      type="number"
                      placeholder="سم"
                      value={formData.waist}
                      onChange={(e) => handleInputChange("waist", e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      حەوز
                    </label>
                    <Input
                      data-testid="input-hips"
                      type="number"
                      placeholder="سم"
                      value={formData.hips}
                      onChange={(e) => handleInputChange("hips", e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      قۆڵ
                    </label>
                    <Input
                      data-testid="input-arms"
                      type="number"
                      placeholder="سم"
                      value={formData.arms}
                      onChange={(e) => handleInputChange("arms", e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">
                      ڕان
                    </label>
                    <Input
                      data-testid="input-thighs"
                      type="number"
                      placeholder="سم"
                      value={formData.thighs}
                      onChange={(e) => handleInputChange("thighs", e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.1"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  تێبینییەکان
                </label>
                <Textarea
                  data-testid="input-notes"
                  placeholder="هەر تێبینییەک لەسەر ئەم پێوانەیە..."
                  value={formData.notes}
                  onChange={(e) => handleInputChange("notes", e.target.value)}
                  className="rounded-xl min-h-[80px]"
                />
              </div>

              <Button
                data-testid="button-submit-measurement"
                type="submit"
                disabled={createMutation.isPending}
                className="w-full h-12 text-lg font-bold rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:shadow-xl hover:scale-[1.02] transition-all"
              >
                {createMutation.isPending ? (
                  <span className="flex items-center gap-2">
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                    />
                    پاشەکەوت دەکرێت...
                  </span>
                ) : (
                  "تۆمارکردنی پێوانە"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-measurement-history"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <Calendar className="h-5 w-5 text-[#8B5CF6]" />
              مێژووی پێوانەکان
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div data-testid="loading-measurements" className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : sortedMeasurements.length === 0 ? (
              <div data-testid="empty-measurements" className="text-center py-12">
                <Scale className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg">هێشتا هیچ پێوانەیەک تۆمار نەکراوە</p>
                <p className="text-slate-400 text-sm">بە تۆمارکردنی یەکەم پێوانەی خۆت لە سەرەوە دەست پێ بکە!</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {sortedMeasurements.map((measurement, index) => {
                    const isExpanded = expandedMeasurements.has(measurement.id);
                    const prevMeasurement = sortedMeasurements[index + 1];
                    const weightDiff = prevMeasurement && measurement.weight != null && prevMeasurement.weight != null
                      ? measurement.weight - prevMeasurement.weight
                      : null;

                    return (
                      <motion.div
                        key={measurement.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -20 }}
                        transition={{ delay: index * 0.05 }}
                        data-testid={`measurement-card-${measurement.id}`}
                        className="border border-slate-100 rounded-2xl overflow-hidden hover-reveal"
                      >
                        <div
                          className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                          onClick={() => toggleExpand(measurement.id)}
                          data-testid={`button-expand-measurement-${measurement.id}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl flex items-center justify-center">
                              <span className="text-lg font-bold text-[#8B5CF6]">
                                {format(new Date(measurement.date), "d")}
                              </span>
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">
                                {format(new Date(measurement.date), "MMMM d, yyyy")}
                              </p>
                              <div className="flex items-center gap-3 text-sm text-slate-500">
                                {measurement.weight != null && (
                                  <span className="flex items-center gap-1">
                                    <Scale className="h-3.5 w-3.5" />
                                    {measurement.weight} کگم
                                    {weightDiff != null && (
                                      <span className={`ml-1 text-xs ${
                                        weightDiff < 0 ? 'text-green-600' : weightDiff > 0 ? 'text-red-500' : ''
                                      }`}>
                                        ({weightDiff > 0 ? '+' : ''}{weightDiff.toFixed(1)})
                                      </span>
                                    )}
                                  </span>
                                )}
                                {measurement.bodyFat != null && (
                                  <span className="flex items-center gap-1">
                                    <Target className="h-3.5 w-3.5" />
                                    {measurement.bodyFat}%
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronUp className="h-5 w-5 text-slate-400" />
                            ) : (
                              <ChevronDown className="h-5 w-5 text-slate-400" />
                            )}
                          </div>
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="border-t border-slate-100 bg-slate-50/50"
                            >
                              <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                                {measurement.chest != null && (
                                  <div data-testid={`measurement-chest-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">سنگ</p>
                                    <p className="font-semibold text-slate-700">{measurement.chest} سم</p>
                                  </div>
                                )}
                                {measurement.waist != null && (
                                  <div data-testid={`measurement-waist-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">کەمەر</p>
                                    <p className="font-semibold text-slate-700">{measurement.waist} سم</p>
                                  </div>
                                )}
                                {measurement.hips != null && (
                                  <div data-testid={`measurement-hips-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">حەوز</p>
                                    <p className="font-semibold text-slate-700">{measurement.hips} سم</p>
                                  </div>
                                )}
                                {measurement.arms != null && (
                                  <div data-testid={`measurement-arms-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">قۆڵ</p>
                                    <p className="font-semibold text-slate-700">{measurement.arms} سم</p>
                                  </div>
                                )}
                                {measurement.thighs != null && (
                                  <div data-testid={`measurement-thighs-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">ڕان</p>
                                    <p className="font-semibold text-slate-700">{measurement.thighs} سم</p>
                                  </div>
                                )}
                                {measurement.notes && (
                                  <div className="col-span-2 md:col-span-4" data-testid={`measurement-notes-${measurement.id}`}>
                                    <p className="text-xs text-slate-500">تێبینییەکان</p>
                                    <p className="text-sm text-slate-600 italic">"{measurement.notes}"</p>
                                  </div>
                                )}
                                {!measurement.chest && !measurement.waist && !measurement.hips && !measurement.arms && !measurement.thighs && !measurement.notes && (
                                  <p className="text-sm text-slate-400 col-span-2 md:col-span-4 text-center py-2">
                                    هیچ پێوانەیەکی زیادە تۆمار نەکراوە
                                  </p>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
