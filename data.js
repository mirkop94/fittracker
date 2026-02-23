// ============================================================
// data.js — All program data: phases, workouts, exercises
// ============================================================

const PROGRAM_DATA = {
  phases: [
    {
      id: 1,
      name: "Phase 1",
      label: "Foundation Cut",
      weeks: [1, 8],
      calories: 2200,
      protein: 180,
      fat: 70,
      stepsMin: 10000,
      stepsMax: 12000,
      stepsTarget: 10000,
      carbsAuto: true, // (2200 - 180*4 - 70*9) / 4
      description: "Build habits, establish deficit, learn the movements."
    },
    {
      id: 2,
      name: "Phase 2",
      label: "Accelerate",
      weeks: [9, 16],
      calories: 2050,
      caloriesMax: 2200,
      protein: 185,
      fat: 65,
      stepsMin: 12000,
      stepsMax: 14000,
      stepsTarget: 12000,
      carbsAuto: true,
      description: "Increase output, add complexity if pain ≤ 3."
    },
    {
      id: 3,
      name: "Phase 3",
      label: "Diet Break",
      weeks: [17, 20],
      calories: 2600,
      protein: 180,
      fat: 80,
      stepsMin: 10000,
      stepsMax: 12000,
      stepsTarget: 10000,
      carbsAuto: true,
      description: "Refeed, recover, maintain strength with 5×5 style."
    },
    {
      id: 4,
      name: "Phase 4",
      label: "Final Push",
      weeks: [21, 24],
      calories: 2000,
      protein: 185,
      fat: 60,
      stepsMin: 12000,
      stepsMax: 15000,
      stepsTarget: 12000,
      carbsAuto: true,
      description: "Peak deficit, higher density, optional incline treadmill."
    }
  ],

  // Workout rotation: 4 days/week
  workoutTypes: ["Upper Push", "Posterior Chain Lower", "Upper Pull", "Lower Glutes/Hamstrings + Core"],

  exercises: {
    "Upper Push": {
      phase1: [
        { name: "Incline DB Press", sets: 3, repsMin: 8, repsMax: 12, notes: "Control the negative" },
        { name: "Seated DB Shoulder Press", sets: 3, repsMin: 10, repsMax: 15, notes: "Full ROM" },
        { name: "Cable Lateral Raise", sets: 3, repsMin: 12, repsMax: 15, notes: "Light weight, feel the delt" },
        { name: "Tricep Rope Pushdown", sets: 3, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Overhead Tricep Extension", sets: 3, repsMin: 10, repsMax: 12, notes: "" }
      ],
      phase2: [
        { name: "Flat DB Press", sets: 4, repsMin: 8, repsMax: 12, notes: "Progress from incline" },
        { name: "Seated DB Shoulder Press", sets: 4, repsMin: 8, repsMax: 12, notes: "" },
        { name: "Cable Lateral Raise", sets: 3, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Close-Grip Push-up", sets: 3, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Tricep Rope Pushdown", sets: 3, repsMin: 12, repsMax: 15, notes: "" }
      ],
      phase3: [
        { name: "Barbell Bench Press", sets: 5, repsMin: 5, repsMax: 5, notes: "5×5 protocol" },
        { name: "Overhead Press", sets: 5, repsMin: 5, repsMax: 5, notes: "5×5 protocol" },
        { name: "Dips", sets: 3, repsMin: 6, repsMax: 10, notes: "" }
      ],
      phase4: [
        { name: "Incline DB Press", sets: 4, repsMin: 8, repsMax: 12, notes: "Short rest 60s" },
        { name: "Cable Fly", sets: 3, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Seated DB Shoulder Press", sets: 3, repsMin: 10, repsMax: 12, notes: "" },
        { name: "Lateral Raise", sets: 4, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Tricep Superset", sets: 3, repsMin: 10, repsMax: 15, notes: "Pushdown + overhead back to back" }
      ]
    },
    "Posterior Chain Lower": {
      phase1: [
        { name: "Romanian Deadlift", sets: 3, repsMin: 10, repsMax: 12, notes: "Hip hinge, feel the hamstring stretch" },
        { name: "Leg Press (feet high)", sets: 3, repsMin: 12, repsMax: 15, notes: "Knee-friendly alternative" },
        { name: "Seated Leg Curl", sets: 3, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Standing Calf Raise", sets: 4, repsMin: 15, repsMax: 20, notes: "" },
        { name: "Nordic Curl Eccentric", sets: 3, repsMin: 5, repsMax: 8, notes: "Very slow negative" }
      ],
      phase2: [
        { name: "Romanian Deadlift", sets: 4, repsMin: 8, repsMax: 12, notes: "" },
        { name: "Goblet Squat", sets: 3, repsMin: 10, repsMax: 15, notes: "Add if knee pain ≤ 3" },
        { name: "Step-ups", sets: 3, repsMin: 10, repsMax: 12, notes: "Each leg, add if pain ≤ 3" },
        { name: "Seated Leg Curl", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Standing Calf Raise", sets: 4, repsMin: 15, repsMax: 20, notes: "" }
      ],
      phase3: [
        { name: "Deadlift", sets: 5, repsMin: 5, repsMax: 5, notes: "5×5 protocol" },
        { name: "Romanian Deadlift", sets: 3, repsMin: 8, repsMax: 10, notes: "" },
        { name: "Leg Curl", sets: 3, repsMin: 10, repsMax: 12, notes: "" }
      ],
      phase4: [
        { name: "Romanian Deadlift", sets: 4, repsMin: 8, repsMax: 12, notes: "Short rest" },
        { name: "Leg Press", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Seated Leg Curl", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Standing Calf Raise", sets: 4, repsMin: 15, repsMax: 20, notes: "" },
        { name: "Incline Treadmill Walk", sets: 1, repsMin: 20, repsMax: 30, notes: "Optional: 20-30 min, 8% incline, 3.5mph" }
      ]
    },
    "Upper Pull": {
      phase1: [
        { name: "Lat Pulldown", sets: 3, repsMin: 10, repsMax: 12, notes: "Full stretch at top" },
        { name: "Seated Cable Row", sets: 3, repsMin: 10, repsMax: 12, notes: "Drive elbows back" },
        { name: "Face Pull", sets: 3, repsMin: 15, repsMax: 20, notes: "External rotation, great for shoulders" },
        { name: "DB Bicep Curl", sets: 3, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Hammer Curl", sets: 3, repsMin: 10, repsMax: 12, notes: "" }
      ],
      phase2: [
        { name: "Pull-up or Assisted Pull-up", sets: 4, repsMin: 6, repsMax: 10, notes: "" },
        { name: "Seated Cable Row", sets: 4, repsMin: 10, repsMax: 12, notes: "" },
        { name: "Single-Arm DB Row", sets: 3, repsMin: 10, repsMax: 12, notes: "Each side" },
        { name: "Face Pull", sets: 3, repsMin: 15, repsMax: 20, notes: "" },
        { name: "DB Bicep Curl", sets: 3, repsMin: 10, repsMax: 15, notes: "" }
      ],
      phase3: [
        { name: "Barbell Row", sets: 5, repsMin: 5, repsMax: 5, notes: "5×5 protocol" },
        { name: "Weighted Pull-up", sets: 3, repsMin: 5, repsMax: 8, notes: "" },
        { name: "Face Pull", sets: 3, repsMin: 12, repsMax: 15, notes: "" }
      ],
      phase4: [
        { name: "Lat Pulldown", sets: 4, repsMin: 8, repsMax: 12, notes: "Short rest 60s" },
        { name: "Seated Cable Row", sets: 4, repsMin: 8, repsMax: 12, notes: "" },
        { name: "Face Pull", sets: 3, repsMin: 15, repsMax: 20, notes: "" },
        { name: "Incline DB Curl", sets: 3, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Hammer Curl", sets: 3, repsMin: 10, repsMax: 12, notes: "" }
      ]
    },
    "Lower Glutes/Hamstrings + Core": {
      phase1: [
        { name: "Hip Thrust", sets: 3, repsMin: 12, repsMax: 15, notes: "Full hip extension, squeeze at top" },
        { name: "Cable Kickback", sets: 3, repsMin: 12, repsMax: 15, notes: "Each leg" },
        { name: "Lying Leg Curl", sets: 3, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Plank", sets: 3, repsMin: 30, repsMax: 60, notes: "Seconds" },
        { name: "Dead Bug", sets: 3, repsMin: 8, repsMax: 10, notes: "Each side" },
        { name: "Cable Crunch", sets: 3, repsMin: 15, repsMax: 20, notes: "" }
      ],
      phase2: [
        { name: "Hip Thrust", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Bulgarian Split Squat", sets: 3, repsMin: 8, repsMax: 12, notes: "Each leg, if pain ≤ 3" },
        { name: "Lying Leg Curl", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Ab Wheel Rollout", sets: 3, repsMin: 8, repsMax: 12, notes: "" },
        { name: "Hanging Leg Raise", sets: 3, repsMin: 10, repsMax: 15, notes: "" }
      ],
      phase3: [
        { name: "Hip Thrust", sets: 4, repsMin: 8, repsMax: 10, notes: "Heavier" },
        { name: "Lying Leg Curl", sets: 3, repsMin: 8, repsMax: 10, notes: "" },
        { name: "Plank Variations", sets: 3, repsMin: 45, repsMax: 60, notes: "Seconds" }
      ],
      phase4: [
        { name: "Hip Thrust", sets: 4, repsMin: 10, repsMax: 15, notes: "Short rest 60s" },
        { name: "Cable Kickback", sets: 3, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Lying Leg Curl", sets: 4, repsMin: 10, repsMax: 15, notes: "" },
        { name: "Pallof Press", sets: 3, repsMin: 12, repsMax: 15, notes: "" },
        { name: "Hanging Leg Raise", sets: 3, repsMin: 10, repsMax: 15, notes: "" }
      ]
    }
  }
};

// Utility: get phase for a given week number
function getPhaseForWeek(week) {
  return PROGRAM_DATA.phases.find(p => week >= p.weeks[0] && week <= p.weeks[1]) || PROGRAM_DATA.phases[0];
}

// Utility: get phase key string for exercise lookup
function getPhaseKey(phaseId) {
  return ['phase1', 'phase2', 'phase3', 'phase4'][phaseId - 1];
}

// Utility: calculate carbs from phase
function calculateCarbs(phase) {
  const proteinCals = phase.protein * 4;
  const fatCals = phase.fat * 9;
  const remaining = phase.calories - proteinCals - fatCals;
  return Math.round(remaining / 4);
}

// Utility: get workout type for a given day index (0-based, within 4-day cycle)
function getWorkoutTypeForDayIndex(index) {
  return PROGRAM_DATA.workoutTypes[index % 4];
}

// Utility: get exercises for a workout type + phase
function getExercisesForWorkout(workoutType, phaseId) {
  const key = getPhaseKey(phaseId);
  const exercises = PROGRAM_DATA.exercises[workoutType];
  return exercises ? (exercises[key] || exercises['phase1']) : [];
}
