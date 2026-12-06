export type PracticeQuestion = {
    question: string;
    choices: string[];
    answer: string;
};

export const practiceQuestions: PracticeQuestion[] = [
    {
        question: "Momentum is velocity times: ___?",
        choices: ["Mass", "Acceleration", "Force", "Time"],
        answer: "Mass",
    },
    {
        question: "Because momentum has a direction, it is a: ___?",
        choices: ["Scalar quantity", "Vector quantity", "Constant quantity", "Kinetic quantity"],
        answer: "Vector quantity",
    },
    {
        question: "The change in an object's momentum is called: ___?",
        choices: ["Inertia", "Work", "Impulse", "Power"],
        answer: "Impulse",
    },
    {
        question: "Impulse is force times: ___?",
        choices: ["Mass", "Distance", "Velocity", "Time"],
        answer: "Time",
    },
    {
        question: "On a force versus time graph, impulse is the: ___?",
        choices: ["Area under the curve", "Slope of the curve", "Highest point of the curve", "Length of the curve"],
        answer: "Area under the curve",
    },
    {
        question: "If the net external force on a system is zero, its total momentum is: ___?",
        choices: ["Doubled", "Conserved", "Lost", "Reversed"],
        answer: "Conserved",
    },
    {
        question: "In an elastic collision, momentum is conserved and so is: ___?",
        choices: ["Thermal energy", "Gravitational potential energy", "Kinetic energy", "Sound energy"],
        answer: "Kinetic energy",
    },
    {
        question: "The most kinetic energy is lost in a collision when the objects: ___?",
        choices: ["Bounce apart", "Move in opposite directions", "Slow down", "Stick together"],
        answer: "Stick together",
    },
    {
        question: "An object's center of mass sits closer to the: ___?",
        choices: ["More massive part", "Less massive part", "Fastest moving part", "Outer edge"],
        answer: "More massive part",
    },
    {
        question: "When a person walks along a canoe on still water, the canoe moves: ___?",
        choices: ["In the same direction", "In the opposite direction", "Straight up", "Not at all"],
        answer: "In the opposite direction",
    },
];
