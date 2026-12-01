import { describe, expect, it } from 'vitest';
import {
  answer,
  buildQuiz,
  canPlay,
  current,
  formatDuration,
  goodCount,
  isOver,
  kindsFor,
  pickDistractors,
  QUESTION_COUNT,
} from '../src/lib/quiz';
import { BY_LATIN, SPECIES } from '../src/lib/species';
import { fullMedias, seeded } from './fixtures';

describe('déroulement des modes', () => {
  it('son et image : 10 questions du même type', () => {
    expect(kindsFor('son')).toEqual(Array(10).fill('son'));
    expect(kindsFor('image')).toEqual(Array(10).fill('image'));
  });
  it('mix : une image puis un son, en alternance', () => {
    expect(kindsFor('mix')).toEqual(['image', 'son', 'image', 'son', 'image', 'son', 'image', 'son', 'image', 'son']);
  });
});

describe('préparation d’une partie', () => {
  const medias = fullMedias();

  for (const mode of ['son', 'image', 'mix'] as const) {
    it(`mode ${mode} : 10 questions, 4 propositions distinctes dont la bonne`, () => {
      for (let seed = 1; seed < 30; seed++) {
        const quiz = buildQuiz(mode, SPECIES, medias, seeded(seed))!;
        expect(quiz.questions).toHaveLength(QUESTION_COUNT);
        expect(quiz.questions.map((q) => q.kind)).toEqual(kindsFor(mode));
        for (const q of quiz.questions) {
          expect(q.choices).toHaveLength(4);
          expect(new Set(q.choices).size).toBe(4);
          expect(q.choices).toContain(q.answer);
          q.choices.forEach((c) => expect(BY_LATIN.has(c)).toBe(true));
        }
        // un oiseau n'est à deviner qu'une fois par partie
        expect(new Set(quiz.questions.map((q) => q.answer)).size).toBe(QUESTION_COUNT);
      }
    });
  }

  it('la bonne réponse n’est pas toujours à la même place', () => {
    const quiz = buildQuiz('image', SPECIES, medias, seeded(7))!;
    const places = new Set(quiz.questions.map((q) => q.choices.indexOf(q.answer)));
    expect(places.size).toBeGreaterThan(1);
  });

  it('les mauvaises réponses viennent surtout du même milieu', () => {
    const mesange = BY_LATIN.get('Parus major')!;
    for (let seed = 1; seed < 20; seed++) {
      const d = pickDistractors(mesange, SPECIES, seeded(seed));
      expect(d).toHaveLength(3);
      expect(d.filter((s) => s.groupe === 'jardin').length).toBeGreaterThanOrEqual(2);
      expect(d.map((s) => s.latin)).not.toContain('Parus major');
    }
  });

  it('une question ne porte que sur une espèce qui a le bon média', () => {
    const noSound = SPECIES.slice(0, 30).map((s) => s.latin);
    const m = fullMedias({ noSound });
    const quiz = buildQuiz('son', SPECIES, m, seeded(3))!;
    quiz.questions.forEach((q) => expect(noSound).not.toContain(q.answer));
    // mais ces espèces restent proposées comme mauvaises réponses
    const all = quiz.questions.flatMap((q) => q.choices);
    expect(all.some((c) => noSound.includes(c))).toBe(true);
  });

  it('pas assez de médias : partie impossible', () => {
    expect(buildQuiz('son', SPECIES, {}, Math.random)).toBeNull();
    const nine = Object.fromEntries(Object.entries(fullMedias()).slice(0, 9));
    expect(canPlay('image', SPECIES, nine)).toBe(false);
    expect(canPlay('image', SPECIES, fullMedias())).toBe(true);
    // mix : 5 images et 5 sons, sur 10 oiseaux différents
    const ten = Object.fromEntries(Object.entries(fullMedias()).slice(0, 10));
    expect(canPlay('mix', SPECIES, ten)).toBe(true);
  });
});

describe('réponses et score', () => {
  it('compte les bonnes réponses et le temps', () => {
    let quiz = buildQuiz('mix', SPECIES, fullMedias(), seeded(9))!;
    quiz.questions.forEach((q, i) => {
      const pick = i < 7 ? q.answer : q.choices.find((c) => c !== q.answer)!;
      quiz = answer(quiz, pick, 1500);
    });
    expect(isOver(quiz)).toBe(true);
    expect(current(quiz)).toBeNull();
    expect(goodCount(quiz)).toBe(7);
    expect(quiz.elapsedMs).toBe(15000);
  });

  it('ignore une réponse hors propositions ou après la fin', () => {
    let quiz = buildQuiz('image', SPECIES, fullMedias(), seeded(2))!;
    expect(answer(quiz, 'Inconnu', 10)).toBe(quiz);
    for (const q of quiz.questions) quiz = answer(quiz, q.answer, 10);
    expect(answer(quiz, quiz.questions[0].answer, 10)).toBe(quiz);
  });

  it('formate la durée', () => {
    expect(formatDuration(4200)).toBe('4 s');
    expect(formatDuration(65000)).toBe('1 min 05');
    expect(formatDuration(120000)).toBe('2 min');
  });
});
