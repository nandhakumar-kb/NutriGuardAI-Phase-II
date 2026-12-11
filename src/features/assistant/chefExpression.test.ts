import { describe, expect, it } from 'vitest';
import { chefStateForAnswer } from './ChefExpression';
import { answerAssistantQuestion } from './answerQuestion';
describe('Chef Leaf UI states', () => {
  it('distinguishes a comparison, missing input, safe boundary and regular answer', () => {
    const state = (question: string) => chefStateForAnswer(answerAssistantQuestion(question).answer);
    expect(state('Orange vs pear for fibre in 80 g?')).toBe('comparing');
    expect(state('Orange fibre in 1 cup?')).toBe('clarifying');
    expect(state('Can I eat this with diabetes?')).toBe('caution');
    expect(state('What can I cook this week?')).toBe('recommendation');
  });
});
