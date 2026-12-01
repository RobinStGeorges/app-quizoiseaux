import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import Play from '../src/lib/Play.svelte';
import Home from '../src/lib/Home.svelte';
import { answer, buildQuiz, type Quiz } from '../src/lib/quiz';
import { BY_LATIN, SPECIES } from '../src/lib/species';
import { fullMedias, seeded } from './fixtures';

beforeAll(() => {
  // jsdom ne sait pas lire de son
  HTMLMediaElement.prototype.play = function () {
    return Promise.resolve();
  };
  HTMLMediaElement.prototype.pause = function () {};
});

let cmp: Record<string, unknown> | null = null;
afterEach(() => {
  if (cmp) unmount(cmp);
  cmp = null;
  document.body.innerHTML = '';
});

const buttons = () => [...document.querySelectorAll('button')];
const byText = (t: string) => buttons().find((b) => b.textContent?.trim().startsWith(t));
const click = (el: Element | undefined) => {
  if (!el) throw new Error('élément introuvable');
  (el as HTMLElement).click();
  flushSync();
};
const nom = (latin: string) => BY_LATIN.get(latin)!.nom;
const medias = fullMedias();

function renderPlay(start: Quiz) {
  const props = $state({ quiz: start });
  let t = 0;
  cmp = mount(Play, {
    target: document.body,
    props: {
      get quiz() {
        return props.quiz;
      },
      medias,
      endInfo: null,
      onanswer: (pick: string, ms: number) => {
        props.quiz = answer(props.quiz, pick, ms);
      },
      onreplay: () => {},
      onhome: () => {},
      now: () => (t += 1000),
    },
  });
  flushSync();
  return props;
}

describe('écran de partie', () => {
  it('mix : image, puis son, correction, puis résultat après 10 questions', () => {
    const quiz = buildQuiz('mix', SPECIES, medias, seeded(5))!;
    const props = renderPlay(quiz);

    // Question 1 : une photo et 4 propositions
    expect(document.querySelector('h1')?.textContent).toContain('Question 1/10');
    expect(document.querySelector('img')?.getAttribute('src')).toContain('/medias/');
    const q1 = quiz.questions[0];
    q1.choices.forEach((c) => expect(byText(nom(c))).toBeTruthy());

    // Bonne réponse → « Bravo ! »
    click(byText(nom(q1.answer)));
    expect(document.body.textContent).toContain('Bravo !');
    click(byText('Question suivante'));

    // Question 2 : un chant (bouton lecture, pas de photo)
    expect(document.querySelector('h1')?.textContent).toContain('Quel oiseau chante ?');
    expect(document.querySelector('audio')).toBeTruthy();
    expect(document.querySelector('img')).toBeNull();
    const q2 = quiz.questions[1];
    const wrong = q2.choices.find((c) => c !== q2.answer)!;
    click(byText(nom(wrong)));
    expect(document.body.textContent).toContain('Raté…');
    expect(document.querySelector('.choice.good')?.textContent).toContain(nom(q2.answer));
    expect(document.querySelector('.choice.bad')?.textContent).toContain(nom(wrong));
    // Second appui ignoré
    click(byText(nom(q2.answer)));
    expect(props.quiz.picks).toHaveLength(2);
    click(byText('Question suivante'));

    for (let i = 2; i < 10; i++) {
      click(byText(nom(props.quiz.questions[i].answer)));
      click(byText(i === 9 ? 'Voir le résultat' : 'Question suivante'));
    }
    expect(document.querySelector('.big')?.textContent).toBe('9/10');
    expect(document.querySelectorAll('.recap li')).toHaveLength(10);
    expect(byText('Rejouer')).toBeTruthy();
  });
});

describe('accueil', () => {
  it('3 boutons jouer, désactivés sans médias', () => {
    const played: string[] = [];
    cmp = mount(Home, {
      target: document.body,
      props: {
        familyName: 'Famille Test',
        playable: { son: false, image: true, mix: true },
        hasMedia: true,
        board: [],
        boardMode: 'mix',
        boardLoading: false,
        boardError: '',
        myUid: 'u',
        onplay: (m: string) => played.push(m),
        onboardmode: () => {},
      },
    });
    flushSync();
    const modes = [...document.querySelectorAll<HTMLButtonElement>('.mode-btn')];
    expect(modes.map((b) => b.textContent)).toEqual([
      expect.stringContaining('Chants'),
      expect.stringContaining('Images'),
      expect.stringContaining('Mix'),
    ]);
    expect(modes[0].disabled).toBe(true);
    click(modes[2]);
    expect(played).toEqual(['mix']);
  });
});
