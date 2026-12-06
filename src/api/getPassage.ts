import type { Passage } from "../types";
import { samplePassage } from "../data/samplePassage";

export async function getPassage(): Promise<Passage> {
    return samplePassage;
    //change to API call later
}