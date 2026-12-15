import { describe, expect, it } from 'vitest';
import { answerAssistantQuestion, assistantSuggestions } from './answerQuestion';

describe('local Food Assistant', () => {
  it('compares fibre on one equal weight and links both USDA records', () => {
    const { answer } = answerAssistantQuestion(assistantSuggestions[0]);
    expect(answer.text).toContain('80 g of raw edible produce each');
    expect(answer.text).toContain('Pear has more fibre');
    expect(answer.details).toEqual(['Orange: 1.92 g fibre.', 'Pear: 2.48 g fibre.']);
    expect(answer.sources?.map(source => source.url)).toEqual([
      expect.stringContaining('/169097/'), expect.stringContaining('/169118/'),
    ]);
  });

  it('interprets less as requesting the lower amount', () => {
    const { answer } = answerAssistantQuestion('Which has less sugar, pear or orange?');
    expect(answer.text).toContain('Orange has less total sugars');
    expect(answer.details).toContain('Orange: 9.35 g total sugars.');
  });

  it('keeps an unreported amount unknown, without inferring a winner', () => {
    const { answer } = answerAssistantQuestion('Compare the sugar in mango vs orange in 60 g.');
    expect(answer.text).toContain('can’t rank');
    expect(answer.details).toContain('Mango: not available total sugars.');
    expect(answer.sources).toHaveLength(1);
  });

  it('calculates vitamin C in mg and understands a portion follow-up', () => {
    const start = answerAssistantQuestion('Compare vitamin C in broccoli vs orange at 100 g');
    const { answer } = answerAssistantQuestion('What about 50 g?', start.produceContext);
    expect(answer.text).toContain('Broccoli has more vitamin C');
    expect(answer.details).toContain('Broccoli: 44.6 mg vitamin C.');
  });

  it('does not answer for different preparation, different weights, or another unit', () => {
    expect(answerAssistantQuestion('Fibre in cooked carrot').answer.text).toContain('raw produce');
    expect(answerAssistantQuestion('Fibre in 40 g pear vs 60 g orange').answer.text).toContain('one equal weight');
    expect(answerAssistantQuestion('Fibre in 2 apples').answer.text).toContain('weight in grams');
    expect(answerAssistantQuestion('Fibre in 2 cups of spinach').answer.text).toContain('weight of the edible portion in grams');
    expect(answerAssistantQuestion('Fibre in 1–50 g of pear').answer.text).toContain('one equal weight');
    expect(answerAssistantQuestion('Fibre in 0 g pear').answer.text).toContain('between 1 g and 1,000 g');
  });

  it('declines tailored medicine and diet guidance even with food names', () => {
    expect(answerAssistantQuestion('How much mango sugar can I eat with diabetes?').answer.text).toContain('can’t suggest a personal diet');
    expect(answerAssistantQuestion('What should I eat for weight loss?').answer.text).toContain('qualified clinician');
  });

  it('educates about added sugars and directs other questions to the appropriate tool', () => {
    expect(answerAssistantQuestion(assistantSuggestions[1]).answer.text).toContain('part of total sugars');
    expect(answerAssistantQuestion(assistantSuggestions[2]).answer.action?.url).toBe('/label-compare');
    expect(answerAssistantQuestion(assistantSuggestions[3]).answer.action?.url).toBe('/tools?tab=shop');
    expect(answerAssistantQuestion('Tell me a joke').answer.text).toContain('don’t have a checked answer');
  });
});

it('answers sample costs and distinguishes accepted weight from booking',()=>{
  expect(answerAssistantQuestion('How much does KPR lunch cost on Monday?').answer.text).toContain('₹14.33');
  expect(answerAssistantQuestion('KPRIET Sunday lunch week 3').answer.text).toContain('₹47.33');
  expect(answerAssistantQuestion('20 kg booked, 15 kg accepted').answer.text).toContain('5 kg short');
  expect(answerAssistantQuestion('KPR score').answer.text).toContain('54.71%');
  expect(answerAssistantQuestion('KPR menu for diabetes').answer.text).toContain('clinician');
});
