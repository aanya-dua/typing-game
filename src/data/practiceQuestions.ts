import type { Segment } from "../types";

export type PracticeQuestion = {
    question: string;
    choices: string[];
    answer: string;
    // Typed out when the user answers wrong. The blank is where the correct answer goes,
    // and it is hidden as underscores just like the blanks in the passage.
    explanation: Segment[];
    concepts?: number[]; // indices into the passage's concepts array
};

export const practiceQuestions: PracticeQuestion[] = [
    {
        question: "What changes an object's momentum: ___?",
        choices: ["Its size", "A force", "Its temperature", "Its color"],
        answer: "A force",
        explanation: [
            { type: "blank", answer: "A force" },
            { type: "text", value: " changes an object's momentum, because pushing or pulling on it changes how it moves." },
        ],
    },
    {
        question: "To land safely after a jump, the passage says you should: ___?",
        choices: ["Lock your legs straight", "Land on your toes", "Bend your knees", "Jump higher"],
        answer: "Bend your knees",
        explanation: [
            { type: "text", value: "You should " },
            { type: "blank", answer: "bend your knees" },
            { type: "text", value: " when you land, because it spreads the stop over more time so the force on you is smaller." },
        ],
    },
    {
        question: "Momentum is conserved in every collision, even when this changes: ___?",
        choices: ["Kinetic energy", "Total momentum", "Total mass", "The number of objects"],
        answer: "Kinetic energy",
        explanation: [
            { type: "text", value: "Momentum is conserved in every collision even when " },
            { type: "blank", answer: "kinetic energy" },
            { type: "text", value: " changes, because only an outside force can change the total momentum." },
        ],
    },
    {
        question: "The passage's example of an elastic collision is: ___?",
        choices: ["A car crash", "Two lumps of clay", "A bullet hitting a block", "Two billiard balls"],
        answer: "Two billiard balls",
        explanation: [
            { type: "text", value: "The passage's example of an elastic collision is " },
            { type: "blank", answer: "two billiard balls" },
            { type: "text", value: ", because they bounce apart without losing kinetic energy." },
        ],
    },
    {
        question: "In a ballistic pendulum, the bullet embeds in a: ___?",
        choices: ["Block", "Wall", "Spring", "Ball"],
        answer: "Block",
        explanation: [
            { type: "text", value: "In a ballistic pendulum the bullet embeds in a " },
            { type: "blank", answer: "block" },
            { type: "text", value: ", so the bullet and the block move together after the impact." },
        ],
    },
    {
        question: "Right after the impact, the ballistic pendulum's block: ___?",
        choices: ["Stops completely", "Swings upward", "Falls to the ground", "Spins in place"],
        answer: "Swings upward",
        explanation: [
            { type: "text", value: "After the impact the block " },
            { type: "blank", answer: "swings upward" },
            { type: "text", value: ", because its kinetic energy turns into energy stored by its height." },
        ],
    },
    {
        question: "We track the center of mass of real objects because they have: ___?",
        choices: ["Color", "Temperature", "Electric charge", "Size"],
        answer: "Size",
        explanation: [
            { type: "text", value: "Real objects have " },
            { type: "blank", answer: "size" },
            { type: "text", value: ", so we track one point, the center of mass, instead of every part at once." },
        ],
    },
    {
        question: "The center of mass is a position where each part is weighted by its: ___?",
        choices: ["Mass", "Speed", "Volume", "Color"],
        answer: "Mass",
        explanation: [
            { type: "text", value: "Each part is weighted by its " },
            { type: "blank", answer: "mass" },
            { type: "text", value: ", so the heavier parts count more when finding the center of mass." },
        ],
    },
    {
        question: "The center of mass keeps the same velocity, even when the parts inside the system: ___?",
        choices: ["Get pushed from outside", "Move around", "Gain mass from outside", "Get hit by something outside"],
        answer: "Move around",
        explanation: [
            { type: "text", value: "The center of mass keeps the same velocity when the parts " },
            { type: "blank", answer: "move around" },
            { type: "text", value: " inside the system, because only an outside force can change it." },
        ],
    },
    {
        question: "In the canoe example, the canoe is floating on: ___?",
        choices: ["A fast river", "Ocean waves", "Still water", "A muddy pond"],
        answer: "Still water",
        explanation: [
            { type: "text", value: "The canoe is floating on " },
            { type: "blank", answer: "still water" },
            { type: "text", value: ", so no current pushes it and only the person walking makes it move." },
        ],
    },
];
