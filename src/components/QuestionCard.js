/** Presents one question: stem, any supporting data, and its type-specific input. */

import { el } from '../utils/dom.js';
import { questionData } from './questionData.js';
import { getRenderer } from './questionRenderers.js';
import { t } from '../i18n/index.js';

/** `ctx.setLabel`: "Questions 6–10 are based on this graph." when the question is part of a set. */
export function questionCard(question, ctx) {
  const renderer = getRenderer(question.type);

  return el('div.question-card', {}, [
    ctx.setLabel ? el('p.question-card__set', { text: ctx.setLabel }) : null,
    ...questionData(question),
    el('h2.question-card__stem', { text: question.question }),
    question.assertion
      ? el('div.stack', { style: { gap: '8px' } }, [
          el('div.question-card__context', { text: t('Assertion (A): {text}', { text: question.assertion }) }),
          el('div.question-card__context', { text: t('Reason (R): {text}', { text: question.reason }) })
        ])
      : null,
    renderer({ ...ctx, question })
  ]);
}
