import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { Dumbbell, Plus, Trash2, ChevronDown, ChevronUp, Clock, Calendar, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import { getWorkouts, createWorkout, deleteWorkout, getWorkoutWithExercises, Workout, WorkoutExercise } from "@/lib/api";

interface ExerciseInput {
  exerciseName: string;
  sets: number | undefined;
  reps: number | undefined;
  weight: number | undefined;
}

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

export default function WorkoutsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [workoutName, setWorkoutName] = useState("");
  const [workoutDate, setWorkoutDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [duration, setDuration] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<ExerciseInput[]>([]);
  const [currentExercise, setCurrentExercise] = useState<ExerciseInput>({
    exerciseName: "",
    sets: undefined,
    reps: undefined,
    weight: undefined
  });
  const [expandedWorkouts, setExpandedWorkouts] = useState<Set<string>>(new Set());
  const [workoutExercises, setWorkoutExercises] = useState<Record<string, WorkoutExercise[]>>({});

  const memberId = user?.id;

  const { data: workouts = [], isLoading: isLoadingWorkouts } = useQuery({
    queryKey: ["workouts", memberId],
    queryFn: () => getWorkouts(memberId!),
    enabled: !!memberId
  });

  const createMutation = useMutation({
    mutationFn: createWorkout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts", memberId] });
      resetForm();
      toast({
        title: "Workout Logged! 💪",
        description: "Your workout has been saved successfully.",
        className: "bg-green-600 text-white border-none"
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to log workout. Please try again."
      });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: deleteWorkout,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["workouts", memberId] });
      toast({
        title: "Workout Deleted",
        description: "The workout has been removed.",
        className: "bg-slate-600 text-white border-none"
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete workout. Please try again."
      });
    }
  });

  const resetForm = () => {
    setWorkoutName("");
    setWorkoutDate(format(new Date(), "yyyy-MM-dd"));
    setDuration("");
    setNotes("");
    setExercises([]);
    setCurrentExercise({ exerciseName: "", sets: undefined, reps: undefined, weight: undefined });
  };

  const handleAddExercise = () => {
    if (!currentExercise.exerciseName.trim()) return;
    setExercises([...exercises, currentExercise]);
    setCurrentExercise({ exerciseName: "", sets: undefined, reps: undefined, weight: undefined });
  };

  const handleRemoveExercise = (index: number) => {
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workoutName.trim() || !memberId) return;

    createMutation.mutate({
      memberId,
      name: workoutName,
      date: workoutDate,
      duration: duration ? parseInt(duration) : undefined,
      notes: notes || undefined,
      exercises: exercises.map(ex => ({
        exerciseName: ex.exerciseName,
        sets: ex.sets,
        reps: ex.reps,
        weight: ex.weight
      }))
    });
  };

  const toggleWorkoutExpand = async (workoutId: string) => {
    const newExpanded = new Set(expandedWorkouts);
    if (newExpanded.has(workoutId)) {
      newExpanded.delete(workoutId);
    } else {
      newExpanded.add(workoutId);
      if (!workoutExercises[workoutId]) {
        try {
          const data = await getWorkoutWithExercises(workoutId);
          setWorkoutExercises(prev => ({ ...prev, [workoutId]: data.exercises }));
        } catch (error) {
          console.error("Failed to fetch exercises:", error);
        }
      }
    }
    setExpandedWorkouts(newExpanded);
  };

  const handleDeleteWorkout = (workoutId: string) => {
    deleteMutation.mutate(workoutId);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-slate-500">تکایە بچۆ ژوورەوە بۆ بینینی ڕاهێنانەکانت.</p>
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
          <div className="p-3 bg-gradient-to-br from-[#8B5CF6] to-[#3B82F6] rounded-2xl dumbbell-hover">
            <Dumbbell className="h-7 w-7 text-white" />
          </div>
          <h1 data-testid="text-page-title" className="text-3xl md:text-4xl font-bold text-slate-800">
            ڕاهێنانەکانم
          </h1>
        </div>
      </motion.header>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-log-workout"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden floating-card animated-border"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <Plus className="h-5 w-5 text-[#8B5CF6]" />
              تۆمارکردنی ڕاهێنان
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ناوی ڕاهێنان *
                  </label>
                  <Input
                    data-testid="input-workout-name"
                    placeholder="بۆ نموونە: سنگ، قاچ"
                    value={workoutName}
                    onChange={(e) => setWorkoutName(e.target.value)}
                    className="rounded-xl"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    بەروار
                  </label>
                  <Input
                    data-testid="input-workout-date"
                    type="date"
                    value={workoutDate}
                    onChange={(e) => setWorkoutDate(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ماوە (خولەک)
                  </label>
                  <Input
                    data-testid="input-workout-duration"
                    type="number"
                    placeholder="ئارەزوومەندانە"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="rounded-xl"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  تێبینییەکان
                </label>
                <Textarea
                  data-testid="input-workout-notes"
                  placeholder="ڕاهێنانەکە چۆن بوو؟"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="rounded-xl min-h-[80px]"
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">زیادکردنی وەرزشەکان</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-3">
                  <Input
                    data-testid="input-exercise-name"
                    placeholder="ناوی وەرزش"
                    value={currentExercise.exerciseName}
                    onChange={(e) => setCurrentExercise({ ...currentExercise, exerciseName: e.target.value })}
                    className="md:col-span-2 rounded-xl"
                  />
                  <Input
                    data-testid="input-exercise-sets"
                    type="number"
                    placeholder="سێت"
                    value={currentExercise.sets || ""}
                    onChange={(e) => setCurrentExercise({ ...currentExercise, sets: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="rounded-xl"
                    min="0"
                  />
                  <Input
                    data-testid="input-exercise-reps"
                    type="number"
                    placeholder="دووبارە"
                    value={currentExercise.reps || ""}
                    onChange={(e) => setCurrentExercise({ ...currentExercise, reps: e.target.value ? parseInt(e.target.value) : undefined })}
                    className="rounded-xl"
                    min="0"
                  />
                  <Input
                    data-testid="input-exercise-weight"
                    type="number"
                    placeholder="کێش (کگم)"
                    value={currentExercise.weight || ""}
                    onChange={(e) => setCurrentExercise({ ...currentExercise, weight: e.target.value ? parseFloat(e.target.value) : undefined })}
                    className="rounded-xl"
                    min="0"
                    step="0.5"
                  />
                </div>
                <Button
                  data-testid="button-add-exercise"
                  type="button"
                  variant="outline"
                  onClick={handleAddExercise}
                  disabled={!currentExercise.exerciseName.trim()}
                  className="rounded-xl border-[#8B5CF6] text-[#8B5CF6] hover:bg-[#8B5CF6]/10"
                >
                  <Plus className="h-4 w-4 mr-1" /> زیادکردنی وەرزش
                </Button>

                {exercises.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <AnimatePresence>
                      {exercises.map((exercise, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          className="flex items-center justify-between p-3 bg-slate-50 rounded-xl"
                          data-testid={`exercise-item-${index}`}
                        >
                          <div className="flex-1">
                            <span className="font-medium text-slate-700">{exercise.exerciseName}</span>
                            <span className="text-sm text-slate-500 ml-2">
                              {exercise.sets && `${exercise.sets} سێت`}
                              {exercise.sets && exercise.reps && " × "}
                              {exercise.reps && `${exercise.reps} دووبارە`}
                              {exercise.weight && ` @ ${exercise.weight}کگم`}
                            </span>
                          </div>
                          <Button
                            data-testid={`button-remove-exercise-${index}`}
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveExercise(index)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              <Button
                data-testid="button-submit-workout"
                type="submit"
                disabled={!workoutName.trim() || createMutation.isPending}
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
                  "تۆمارکردنی ڕاهێنان"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={cardVariants}>
        <Card
          data-testid="card-workout-history"
          className="rounded-3xl border-none shadow-lg bg-white overflow-hidden"
        >
          <CardHeader>
            <CardTitle className="text-xl flex items-center gap-2 text-slate-800">
              <Calendar className="h-5 w-5 text-[#8B5CF6]" />
              مێژووی ڕاهێنانەکان
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingWorkouts ? (
              <div data-testid="loading-workouts" className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : workouts.length === 0 ? (
              <div data-testid="empty-workouts" className="text-center py-12">
                <Dumbbell className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 text-lg">هێشتا هیچ ڕاهێنانێک تۆمار نەکراوە</p>
                <p className="text-slate-400 text-sm">بە تۆمارکردنی یەکەم ڕاهێنانی خۆت دەست پێ بکە!</p>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {workouts.map((workout: Workout, index: number) => (
                    <motion.div
                      key={workout.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ delay: index * 0.05 }}
                      data-testid={`workout-card-${workout.id}`}
                      className="border border-slate-100 rounded-2xl overflow-hidden hover-reveal"
                    >
                      <div
                        className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors"
                        onClick={() => toggleWorkoutExpand(workout.id)}
                        data-testid={`button-expand-workout-${workout.id}`}
                      >
                        <div className="flex-1">
                          <h3 className="font-semibold text-slate-800">{workout.name}</h3>
                          <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {format(new Date(workout.date), "MMM d, yyyy")}
                            </span>
                            {workout.duration && (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                {workout.duration} خولەک
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            data-testid={`button-delete-workout-${workout.id}`}
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteWorkout(workout.id);
                            }}
                            disabled={deleteMutation.isPending}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          {expandedWorkouts.has(workout.id) ? (
                            <ChevronUp className="h-5 w-5 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                      </div>

                      <AnimatePresence>
                        {expandedWorkouts.has(workout.id) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="border-t border-slate-100 bg-slate-50/50"
                          >
                            <div className="p-4 space-y-2">
                              {workout.notes && (
                                <p className="text-sm text-slate-600 italic mb-3">"{workout.notes}"</p>
                              )}
                              {workoutExercises[workout.id] ? (
                                workoutExercises[workout.id].length > 0 ? (
                                  workoutExercises[workout.id].map((exercise, i) => (
                                    <div
                                      key={exercise.id}
                                      data-testid={`workout-exercise-${exercise.id}`}
                                      className="flex items-center justify-between py-2 px-3 bg-white rounded-lg"
                                    >
                                      <span className="font-medium text-slate-700">{exercise.exerciseName}</span>
                                      <span className="text-sm text-slate-500">
                                        {exercise.sets && `${exercise.sets} سێت`}
                                        {exercise.sets && exercise.reps && " × "}
                                        {exercise.reps && `${exercise.reps} دووبارە`}
                                        {exercise.weight && ` @ ${exercise.weight}کگم`}
                                      </span>
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-sm text-slate-400 text-center py-2">هیچ وەرزشێک تۆمار نەکراوە</p>
                                )
                              ) : (
                                <div className="flex items-center justify-center py-4">
                                  <motion.span
                                    animate={{ rotate: 360 }}
                                    transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                                    className="inline-block w-5 h-5 border-2 border-[#8B5CF6] border-t-transparent rounded-full"
                                  />
                                </div>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
