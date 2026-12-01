// Synthetic data used by unit and real MongoDB integration tests.
export function fixture(category = "planner") {
  const details = {
    planner: {
      services: ["Full event planning"],
      guestCount: 200,
      planningStage: "Starting from scratch",
      support: "End-to-end planning & execution",
    },
    performer: {
      actType: "Live band",
      style: "Jazz",
      performerCount: 4,
      duration: 90,
      equipment: "Provided at the venue",
    },
    crew: {
      roles: ["Stage & production"],
      headcount: 8,
      experience: "Some event experience",
      shiftHours: 8,
      callTime: "09:00",
      meals: "Provided",
    },
  };
  return {
    eventName: "Winter gathering",
    eventType: "Corporate event",
    startDate: "2099-12-12",
    endDate: "",
    location: "Hyderabad",
    venue: "",
    category,
    details: details[category],
    budget: "50000",
    contactName: "Test User",
    email: "test@example.com",
    notes: "",
  };
}
