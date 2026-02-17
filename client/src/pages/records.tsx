import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Trophy, Medal, Target, Plus, Trash2, TrendingUp, Sparkles, Crown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { getPersonalRecords, createPersonalRecord, deletePersonalRecord, type PersonalRecord } from "@/lib/api";

const COMMON_EXERCISES = [
  "Bench Press",
  "Squat",
  "Deadlift",
  "Overhead Press",
  "Barbell Row",
];

const BIG_THREE = ["Bench Press", "Squat", "Deadlift"];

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

const scaleIn = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { 
    opacity: 1, 
    scale: 1,
    transition: { duration: 0.4, ease: "easeOut" as const }
  }
};

const confettiParticles = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  color: ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EC4899'][i % 5],
  angle: (i * 30) * (Math.PI / 180),
}));

export default function RecordsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [exerciseName, setExerciseName] = useState("");
  const [customExercise, setCustomExercise] = useState("");
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("1");
  const [prDate, setPrDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [isNewPR, setIsNewPR] = useState(false);

  const memberId = user?.id;

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["personalRecords", memberId],
    queryFn: () => getPersonalRecords(memberId!),
    enabled: !!memberId
  });

  const createMutation = useMutation({
    mutationFn: createPersonalRecord,
    onSuccess: (newRecord) => {
      queryClient.invalidateQueries({ queryKey: ["personalRecords", memberId] });
      
      const existingPRs = records.filter(r => r.exerciseName === newRecord.exerciseName);
      const wasNewPR = existingPRs.length === 0 || 
        existingPRs.every(r => r.weight < newRecord.weight);
      
      setIsNewPR(wasNewPR);
      setShowSuccess(true);
      
      toast({
        title: wasNewPR ? "🏆 New Personal Record!" : "Record Saved! 💪",
        description: wasNewPR 
          ? `You crushed your ${newRecord.exerciseName} PR with ${newRecord.weight}kg!`
          : `${newRecord.exerciseName}: ${newRecord.weight}kg logged.`,
        className: wasNewPR 
          ? "bg-gradient-to-r from-yellow-500 to-orange-500 text-white border-none"
          : "bg-green-600 text-white border-none"
      });
      
      resetForm();
      setTimeout(() => {
        setShowSuccess(false);
        setIsNewPR(false);
      }, 3000);
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save personal record. Please try again."
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deletePersonalRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["personalRecords", memberId] });
      toast({
        title: "Record Deleted",
        description: "The personal record has been removed.",
        className: "bg-slate-600 text-white border-none"
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete record. Please try again."
      });
    }
  });

  const resetForm = () => {
    setExerciseName("");
    setCustomExercise("");
    setWeight("");
    setReps("1");
    setPrDate(format(new Date(), "yyyy-MM-dd"));
    setNotes("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) return;
    
    const finalExercise = exerciseName === "custom" ? customExercise : exerciseName;
    if (!finalExercise.trim() || !weight) return;

    createMutation.mutate({
      memberId,
      exerciseName: finalExercise.trim(),
      weight: parseFloat(weight),
      reps: parseInt(reps) || 1,
      date: prDate,
      notes: notes || undefined
    });
  };

  const bigThreePRs = useMemo(() => {
    return BIG_THREE.map(exercise => {
      const exercisePRs = records.filter(r => r.exerciseName === exercise);
      if (exercisePRs.length === 0) return { exercise, record: null };
      const best = exercisePRs.reduce((max, r) => r.weight > max.weight ? r : max);
      return { exercise, record: best };
    });
  }, [records]);

  const groupedRecords = useMemo(() => {
    const groups: Record<string, PersonalRecord[]> = {};
    records.forEach(record => {
      if (!groups[record.exerciseName]) {
        groups[record.exerciseName] = [];
      }
      groups[record.exerciseName].push(record);
    });
    
    Object.keys(groups).forEach(exercise => {
      groups[exercise].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    });
    
    return groups;
  }, [records]);

  const getMaxWeight = (exerciseRecords: PersonalRecord[]) => {
    return Math.max(...exerciseRecords.map(r => r.weight));
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">Please log in to view your personal records.</p>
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
          <div className="p-3 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl">
            <Trophy className="h-7 w-7 text-white" />
          </div>
          <h1 data-testid="text-page-title" className="text-3xl md:text-4xl font-bold text-slate-800">
            Personal Records
          </h1>
        </div>
        <p className="text-slate-500">Track your best lifts and celebrate your progress</p>
      </motion.header>

      <motion.div variants={cardVariants} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {bigThreePRs.map(({ exercise, record }) => (
          <Card
            key={exercise}
            data-testid={`card-big3-${exercise.toLowerCase().replace(' ', '-')}`}
            className="rounded-2xl border-none shadow-lg bg-white overflow-hidden floating-card"
          >
            <CardContent className="p-6 text-center">
              <div className="flex items-center justify-center gap-2 mb-3">
                {exercise === "Squat" && <Crown className="h-5 w-5 text-yellow-500" />}
                {exercise === "Deadlift" && <Target className="h-5 w-5 text-red-500" />}
                {exercise === "Bench Press" && <Medal className="h-5 w-5 text-blue-500" />}
                <span className="text-sm font-semibold text-slate-600 uppercase tracking-wide">
                  {exercise}
                </span>
              </div>
              {record ? (
                <>
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.5, type: "spring" }}
                  >
                    <span 
                      data-testid={`text-pr-weight-${exercise.toLowerCase().replace(' ', '-')}`}
                      className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] bg-clip-text text-transparent"
                    >
                      {record.weight}
                    </span>
                    <span className="text-xl text-slate-400 ml-1">kg</span>
                  </motion.div>
                  <p 
                    data-testid={`text-pr-date-${exercise.toLowerCase().replace(' ', '-')}`}
                    className="text-xs text-slate-400 mt-2"
                  >
                    {format(new Date(record.date), "MMM d, yyyy")}
                  </p>
                  {record.reps && record.reps > 1 && (
                    <p className="text-xs text-slate-500 mt-1">
                      {record.reps} reps
                    </p>
                  )}
                </>
              ) : (
                <div className="py-4">
                  <p 
                    data-testid={`text-no-pr-${exercise.toLowerCase().replace(' ', '-')}`}
                    className="text-slate-400 text-lg"
                  >
                    Not set
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Add your first {exercise} PR!</p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </motion.div>

      <motion.div variants={scaleIn}>
        <Card
          data-testid="card-add-pr"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden floating-card animated-border"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <Plus className="h-5 w-5 text-[#8B5CF6]" />
              Add Personal Record
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <AnimatePresence>
                {showSuccess && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center z-10 bg-white/80 rounded-2xl"
                  >
                    {confettiParticles.map((particle) => (
                      <motion.div
                        key={particle.id}
                        initial={{ x: 0, y: 0, opacity: 1 }}
                        animate={{ 
                          x: Math.cos(particle.angle) * 120,
                          y: Math.sin(particle.angle) * 120,
                          opacity: 0
                        }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="absolute w-3 h-3 rounded-full"
                        style={{ backgroundColor: particle.color }}
                      />
                    ))}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: "spring", damping: 10 }}
                      className={`rounded-full p-6 ${isNewPR ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-emerald-500'}`}
                    >
                      {isNewPR ? (
                        <Trophy className="h-12 w-12 text-white" />
                      ) : (
                        <Sparkles className="h-12 w-12 text-white" />
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Exercise *
                    </label>
                    <Select 
                      value={exerciseName} 
                      onValueChange={setExerciseName}
                    >
                      <SelectTrigger 
                        data-testid="select-exercise"
                        className="rounded-xl"
                      >
                        <SelectValue placeholder="Select exercise" />
                      </SelectTrigger>
                      <SelectContent>
                        {COMMON_EXERCISES.map(ex => (
                          <SelectItem key={ex} value={ex}>{ex}</SelectItem>
                        ))}
                        <SelectItem value="custom">Custom Exercise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {exerciseName === "custom" && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Custom Exercise Name *
                      </label>
                      <Input
                        data-testid="input-custom-exercise"
                        placeholder="Enter exercise name"
                        value={customExercise}
                        onChange={(e) => setCustomExercise(e.target.value)}
                        className="rounded-xl"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Weight (kg) *
                    </label>
                    <Input
                      data-testid="input-weight"
                      type="number"
                      placeholder="100"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="rounded-xl"
                      min="0"
                      step="0.5"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Reps
                    </label>
                    <Input
                      data-testid="input-reps"
                      type="number"
                      placeholder="1"
                      value={reps}
                      onChange={(e) => setReps(e.target.value)}
                      className="rounded-xl"
                      min="1"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Date
                    </label>
                    <Input
                      data-testid="input-date"
                      type="date"
                      value={prDate}
                      onChange={(e) => setPrDate(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Notes (optional)
                  </label>
                  <Input
                    data-testid="input-notes"
                    placeholder="How did it feel? Any details to remember?"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <Button
                  data-testid="button-submit-pr"
                  type="submit"
                  disabled={
                    (!exerciseName || (exerciseName === "custom" && !customExercise.trim())) || 
                    !weight || 
                    createMutation.isPending
                  }
                  className="w-full h-12 text-lg font-bold rounded-2xl bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6] hover:shadow-xl hover:scale-[1.02] transition-all"
                >
                  {createMutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        className="inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full"
                      />
                      Saving...
                    </span>
                  ) : (
                    <>
                      <Trophy className="h-5 w-5 mr-2" />
                      Save Personal Record
                    </>
                  )}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-pr-history"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <TrendingUp className="h-5 w-5 text-[#8B5CF6]" />
              PR History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div data-testid="loading-records" className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : Object.keys(groupedRecords).length === 0 ? (
              <div data-testid="empty-records" className="text-center py-12">
                <Trophy className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg">No personal records yet</p>
                <p className="text-slate-400 text-sm">Start by logging your first PR above!</p>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(groupedRecords).map(([exercise, exerciseRecords]) => {
                  const maxWeight = getMaxWeight(exerciseRecords);
                  
                  return (
                    <motion.div
                      key={exercise}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      data-testid={`pr-group-${exercise.toLowerCase().replace(/\s+/g, '-')}`}
                      className="border border-slate-100 rounded-2xl overflow-hidden"
                    >
                      <div className="bg-gradient-to-r from-slate-50 to-slate-100 px-4 py-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">{exercise}</span>
                          <span className="text-xs bg-[#8B5CF6]/10 text-[#8B5CF6] px-2 py-0.5 rounded-full">
                            Best: {maxWeight}kg
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">
                          {exerciseRecords.length} record{exerciseRecords.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                      
                      <div className="p-3 space-y-2">
                        <AnimatePresence>
                          {exerciseRecords.map((record, index) => {
                            const isMax = record.weight === maxWeight;
                            const progressWidth = (record.weight / maxWeight) * 100;
                            
                            return (
                              <motion.div
                                key={record.id}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                transition={{ delay: index * 0.05 }}
                                data-testid={`pr-record-${record.id}`}
                                className={`relative p-3 rounded-xl ${isMax ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200' : 'bg-slate-50'}`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-3">
                                    {isMax && (
                                      <motion.div
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        transition={{ type: "spring", damping: 10 }}
                                      >
                                        <Trophy className="h-5 w-5 text-yellow-500" />
                                      </motion.div>
                                    )}
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span 
                                          data-testid={`text-record-weight-${record.id}`}
                                          className="font-bold text-slate-800 text-lg"
                                        >
                                          {record.weight}kg
                                        </span>
                                        {record.reps && record.reps > 1 && (
                                          <span className="text-sm text-slate-500">
                                            × {record.reps} reps
                                          </span>
                                        )}
                                        {isMax && (
                                          <span 
                                            data-testid={`badge-pr-${record.id}`}
                                            className="text-xs bg-yellow-400 text-yellow-900 px-2 py-0.5 rounded-full font-semibold animate-pulse"
                                          >
                                            PR
                                          </span>
                                        )}
                                      </div>
                                      <p 
                                        data-testid={`text-record-date-${record.id}`}
                                        className="text-xs text-slate-400"
                                      >
                                        {format(new Date(record.date), "MMM d, yyyy")}
                                      </p>
                                      {record.notes && (
                                        <p className="text-xs text-slate-500 mt-1 italic">
                                          "{record.notes}"
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  
                                  <Button
                                    data-testid={`button-delete-pr-${record.id}`}
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => deleteMutation.mutate(record.id)}
                                    disabled={deleteMutation.isPending}
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                                
                                {exerciseRecords.length > 1 && (
                                  <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${progressWidth}%` }}
                                      transition={{ duration: 0.5, delay: index * 0.1 }}
                                      className={`h-full rounded-full ${isMax ? 'bg-gradient-to-r from-yellow-400 to-orange-500' : 'bg-gradient-to-r from-[#8B5CF6] to-[#3B82F6]'}`}
                                    />
                                  </div>
                                )}
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
