// The words of the grammar videos. PTE Studio and smartlabs.lk have the same file. The voice clips are made from these lines.

export const STEPS = ['The mistake', 'The rule', 'Two more examples', 'In the exam', 'Your turn'];
/** One voice line. wait: quiet seconds after it. The clip of line 3 of "order" is /grammar/video/order-3.mp3. */
export type Line = [say: string, wait?: number];
/** Five steps in every video. A changed line needs a new clip and a new entry in grammar-video-times.ts. */
export const videos: Record<string, Line[][]> = {
  order: [
    [['Every day goes she to work.'], ['The words are right. The order is wrong.', 0.8]],
    [['English has parking places.'], ['First, who. She.'], ['Then, the action. Goes.'], ['Then, where. To work.'], ['And when comes last. Every day.'], ['She goes to work every day.', 0.9]],
    [['Try a longer one.'], ['She works in a bank on Mondays.', 0.7], ['One more rule. Never, always and usually go before the action.'], ['She never eats meat.', 0.9]],
    [['In Write from Dictation, write the words you hear.'], ['Then check the order. Who, action, where, when.', 0.9]],
    [['Your turn. Where does “usually” go? He drinks tea.', 5.4], ['He usually drinks tea.', 0.6], ['Good. Now play the lesson.', 0.6]],
  ],
};
