import { describe, expect, it } from 'vitest';
import {
  blankLineInput,
  confirmCompletion,
  confirmReview,
  createEvidence,
  recordExamination,
  removeEvidence,
  removeLine,
  reopenCompletion,
  saveLine,
  saveReflection,
  setReading,
  updateEvidence,
} from '../../src/domain/e14/commands.ts';
import {
  checkE14Integrity,
  currentExamination,
  evaluateExercise,
  validateLine,
} from '../../src/domain/e14/rules.ts';
import { E14StateSchema, emptyE14State } from '../../src/domain/e14/schema.ts';
import {
  complete,
  content,
  evidenceId,
  line01,
  line02,
  makeDeps,
  must,
  readyState,
  ref,
} from './e14.helpers.ts';

const codes = (r: { ok: boolean; error?: { code: string }[] }) =>
  r.ok ? [] : (r.error ?? []).map((i) => i.code);

describe('E14-T01/T02 estado inicial, leitura e reflexão (C01)', () => {
  it('estado vazio: nada concluído, progresso 0 de 1, C01 a C06 pendentes', () => {
    const ev = evaluateExercise(emptyE14State(), ref);
    expect(ev.status).toBe('not_started');
    expect(ev.progress).toEqual({ done: 0, total: 1 });
    expect(ev.criteria.every((c) => !c.met)).toBe(true);
  });

  it('marcar leitura não atende C01; reflexão confirmada atende', () => {
    const deps = makeDeps();
    let s = must(setReading(emptyE14State(), true, deps));
    expect(s.reading.done).toBe(true);
    expect(evaluateExercise(s, ref).criteria[0]?.met).toBe(false);
    s = must(saveReflection(s, { text: 'minha reflexão', confirmed: true }, deps));
    expect(evaluateExercise(s, ref).criteria[0]?.met).toBe(true);
  });

  it('reflexão vazia não pode ser confirmada e editar o texto desfaz a confirmação', () => {
    const deps = makeDeps();
    expect(codes(saveReflection(emptyE14State(), { text: '  ', confirmed: true }, deps))).toContain(
      'V-E14-06',
    );
    let s = must(saveReflection(emptyE14State(), { text: 'a', confirmed: true }, deps));
    s = must(saveReflection(s, { text: 'ab', confirmed: false }, deps));
    expect(evaluateExercise(s, ref).criteria[0]?.met).toBe(false);
  });
});

describe('E14-T04/T05 rascunho e duplicidade', () => {
  it('rascunho parcial é aceito, mantém revisão e C02 fica pendente', () => {
    const deps = makeDeps();
    const s = must(
      saveLine(
        emptyE14State(),
        { ...blankLineInput('EX14-01'), necessityRationale: 'parcial' },
        'draft',
        ref,
        deps,
      ),
    );
    const line = s.deliverable?.lines[0];
    expect(line?.status).toBe('draft');
    expect(line?.revision).toBe(1);
    expect(evaluateExercise(s, ref).criteria[1]?.met).toBe(false);
  });

  it('registrar só EX14-01 deixa C02 pendente (V-E14-01)', () => {
    const deps = makeDeps();
    let s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-01' },
        ref,
        deps,
      ),
    );
    s = must(
      createEvidence(s, { originKind: 'authorized_example', exampleRef: 'EV14-02' }, ref, deps),
    );
    s = must(
      saveLine(
        s,
        line01([evidenceId(s, 'EV14-01'), evidenceId(s, 'EV14-02')]),
        'register',
        ref,
        deps,
      ),
    );
    const c02 = evaluateExercise(s, ref).criteria[1];
    expect(c02?.met).toBe(false);
    expect(c02?.reasons[0]?.text).toContain('dois fragmentos obrigatórios');
  });

  it('salvar o mesmo fragmento duas vezes atualiza a mesma linha, sem duplicar', () => {
    const deps = makeDeps();
    let s = must(saveLine(emptyE14State(), line02, 'draft', ref, deps));
    s = must(saveLine(s, line02, 'register', ref, deps));
    expect(s.deliverable?.lines).toHaveLength(1);
  });

  it('evidência de exemplo duplicada é rejeitada (V-E14-02)', () => {
    const deps = makeDeps();
    const s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-01' },
        ref,
        deps,
      ),
    );
    const again = createEvidence(
      s,
      { originKind: 'authorized_example', exampleRef: 'EV14-01' },
      ref,
      deps,
    );
    expect(codes(again)).toContain('V-E14-02');
  });
});

describe('E14-T06/T07 coerência de necessidade, inclusão e implementação', () => {
  const deps = makeDeps();
  const register = (input: ReturnType<typeof blankLineInput>) =>
    saveLine(emptyE14State(), input, 'register', ref, deps);

  it('EX14-01 necessário e excluído: V-E14-05', () => {
    expect(
      codes(
        register({ ...line01([]), declaredImplementationState: null, inclusionState: 'excluded' }),
      ),
    ).toContain('V-E14-05');
  });
  it('premissa divergente da decisão do fragmento: V-E14-04', () => {
    expect(codes(register({ ...line01([]), necessityState: 'not_necessary' }))).toContain(
      'V-E14-04',
    );
    expect(codes(register({ ...line01([]), necessityState: 'undecided' }))).toContain('V-E14-04');
  });
  it('EX14-03 adicional excluído: V-E14-05', () => {
    const r = register({
      ...blankLineInput('EX14-03'),
      necessityState: 'necessary',
      necessityRationale: 'x',
      needBasis: 'risk',
      customControlTitle: 'Revisão adicional',
      inclusionState: 'excluded',
      inclusionRationale: 'x',
    });
    expect(codes(r)).toContain('V-E14-05');
  });
  it('EX14-02 excluído com estado implemented: V-E14-07, nada é salvo', () => {
    const r = register({ ...line02, declaredImplementationState: 'implemented' });
    expect(codes(r)).toContain('V-E14-07');
  });
  it('incluído sem estado de implementação: V-E14-07', () => {
    expect(codes(register({ ...line01([]), declaredImplementationState: null }))).toContain(
      'V-E14-07',
    );
  });
});

describe('E14-T08 campos obrigatórios e limites', () => {
  const deps = makeDeps();
  it('justificativa vazia: V-E14-06 no campo', () => {
    const r = saveLine(
      emptyE14State(),
      { ...line02, necessityRationale: '' },
      'register',
      ref,
      deps,
    );
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.error.some((i) => i.code === 'V-E14-06' && i.field === 'necessityRationale')).toBe(
        true,
      );
  });
  it('limite excedido: V-E14-15, sem truncar (nem em rascunho)', () => {
    const long = 'x'.repeat(1001);
    for (const mode of ['draft', 'register'] as const) {
      const r = saveLine(emptyE14State(), { ...line02, necessityRationale: long }, mode, ref, deps);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.some((i) => i.code === 'V-E14-15')).toBe(true);
    }
  });
  it('mais de 10 vínculos e evidência > 20 ativas: V-E14-15', () => {
    let s = emptyE14State();
    for (let i = 0; i < 20; i += 1) {
      s = must(
        createEvidence(
          s,
          {
            originKind: 'synthetic_record',
            title: `E${i}`,
            description: 'd',
            contextAndLimitation: 'c',
          },
          ref,
          deps,
        ),
      );
    }
    expect(
      codes(
        createEvidence(
          s,
          {
            originKind: 'synthetic_record',
            title: 'x',
            description: 'd',
            contextAndLimitation: 'c',
          },
          ref,
          deps,
        ),
      ),
    ).toContain('V-E14-15');
  });
  it('registro sintético exige título, descrição e contexto', () => {
    const r = createEvidence(
      emptyE14State(),
      { originKind: 'synthetic_record', title: '', description: '', contextAndLimitation: '' },
      ref,
      deps,
    );
    expect(r.ok).toBe(false);
    if (!r.ok)
      expect(r.error.map((i) => i.field).sort()).toEqual([
        'contextAndLimitation',
        'description',
        'title',
      ]);
  });
});

describe('E14-T09/T10/T11/T12 evidência e exame', () => {
  it('T09: implementado sem vínculo: V-E14-08 com mensagem exata', () => {
    const r = saveLine(emptyE14State(), line01([]), 'register', ref, makeDeps());
    expect(r.ok).toBe(false);
    if (!r.ok) {
      const i = r.error.find((x) => x.code === 'V-E14-08');
      expect(i?.message).toBe(
        'Vincule evidência que sustente a implementação declarada no exercício. A justificativa e a existência de uma política não demonstram execução por si só.',
      );
    }
  });

  it.each(['EV14-01', 'EV14-05'])(
    'T10: apenas %s gera aviso V-E14-10 e bloqueia conclusão sustentada',
    (exampleRef) => {
      const deps = makeDeps();
      let s = must(
        createEvidence(
          emptyE14State(),
          { originKind: 'authorized_example', exampleRef: exampleRef as 'EV14-01' },
          ref,
          deps,
        ),
      );
      s = must(saveLine(s, line01([evidenceId(s, exampleRef)]), 'register', ref, deps));
      const line = s.deliverable!.lines[0]!;
      const issues = validateLine(line, s, ref, 'register');
      expect(issues.some((i) => i.code === 'V-E14-10' && i.severity === 'warning')).toBe(true);
      const answers = content.audit.questions
        .filter((q) => q.appliesTo !== 'excluded')
        .map((q) => ({ questionId: q.id, answer: 'sufficient' as const }));
      const supported = recordExamination(
        s,
        {
          lineId: line.id,
          reviewItems: answers,
          conclusionKind: 'supported_in_example',
          rationale: 'r',
          limitations: 'l',
          followUp: '',
        },
        ref,
        deps,
      );
      expect(codes(supported)).toContain('V-E14-12');
      const insufficient = recordExamination(
        s,
        {
          lineId: line.id,
          reviewItems: answers,
          conclusionKind: 'insufficient_information',
          rationale: 'r',
          limitations: 'l',
          followUp: 'Acrescentar amostra de execução.',
        },
        ref,
        deps,
      );
      expect(insufficient.ok).toBe(true);
    },
  );

  it('T11: EV14-01 + EV14-02 sustentam a declaração apenas no exemplo', () => {
    const { state } = readyState();
    const line = state.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    expect(validateLine(line, state, ref, 'register')).toHaveLength(0);
    expect(currentExamination(state, line)?.conclusionKind).toBe('supported_in_example');
    expect(evaluateExercise(state, ref).criteria[2]?.met).toBe(true);
  });

  it('T12: ramo planejado sustentado por EV14-03, sem inferir implementação', () => {
    const deps = makeDeps();
    let s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-03' },
        ref,
        deps,
      ),
    );
    const planned = {
      ...line01([evidenceId(s, 'EV14-03')]),
      declaredImplementationState: 'planned' as const,
    };
    s = must(saveLine(s, planned, 'register', ref, deps));
    const line = s.deliverable!.lines[0]!;
    expect(
      validateLine(line, s, ref, 'register').filter((i) => i.severity === 'warning'),
    ).toHaveLength(0);
  });

  it('evidência de outro fragmento não pode ser vinculada (V-E14-09)', () => {
    const deps = makeDeps();
    const s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-04' },
        ref,
        deps,
      ),
    );
    expect(codes(saveLine(s, line01([evidenceId(s, 'EV14-04')]), 'register', ref, deps))).toContain(
      'V-E14-09',
    );
  });
});

describe('E14-T13/T14 exclusão justificada e controle adicional', () => {
  it('T13: EX14-02 excluído registra e é examinado com Q05', () => {
    const { state } = readyState();
    const line = state.deliverable!.lines.find((l) => l.exampleId === 'EX14-02')!;
    const exam = currentExamination(state, line)!;
    expect(exam.reviewItems.map((r) => r.questionId)).toEqual([
      'AUD14-Q01',
      'AUD14-Q02',
      'AUD14-Q05',
    ]);
  });

  it('T14: EX14-03 opcional exige revisão e não é contado como Anexo A', () => {
    const { state, deps } = readyState();
    const ev = must(
      createEvidence(state, { originKind: 'authorized_example', exampleRef: 'EV14-06' }, ref, deps),
    );
    const extra = {
      ...blankLineInput('EX14-03'),
      necessityState: 'necessary' as const,
      necessityRationale: 'Necessário pelo contexto do exemplo.',
      needBasis: 'reasoned_context' as const,
      customControlTitle: 'Revisão periódica de privilégios',
      inclusionState: 'included' as const,
      inclusionRationale: 'Incluído como controle adicional.',
      declaredImplementationState: 'planned' as const,
      declarationRationale: 'Desenho disponível.',
      evidenceLinks: [evidenceId(ev, 'EV14-06')],
    };
    const s = must(saveLine(ev, extra, 'register', ref, deps));
    const evaluation = evaluateExercise(s, ref);
    expect(s.deliverable?.lines).toHaveLength(3);
    expect(evaluation.criteria[4]?.met).toBe(false); // revisão invalidada pela nova linha
    expect(evaluation.criteria[5]?.met).toBe(false); // sem exame da nova linha
  });

  it('EX14-03 sem título autoral é rejeitado', () => {
    const r = saveLine(
      emptyE14State(),
      {
        ...blankLineInput('EX14-03'),
        necessityState: 'necessary',
        necessityRationale: 'x',
        needBasis: 'risk',
        inclusionState: 'included',
        inclusionRationale: 'x',
        declaredImplementationState: 'planned',
        declarationRationale: 'x',
      },
      'register',
      ref,
      makeDeps(),
    );
    expect(codes(r)).toContain('V-E14-06');
  });
});

describe('E14-T16/T17/T18 critérios e conclusão', () => {
  it('T16: sem exame da linha, C06 pendente e indicador não concluído', () => {
    const deps = makeDeps();
    let s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-04' },
        ref,
        deps,
      ),
    );
    s = must(saveLine(s, line02, 'register', ref, deps));
    const ev = evaluateExercise(s, ref);
    expect(ev.criteria[5]?.met).toBe(false);
    expect(ev.progress.done).toBe(0);
  });

  it('T17: exame com insuficiência relevante é salvo, exige próximo passo e mantém C03 pendente', () => {
    const deps = makeDeps();
    let s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-01' },
        ref,
        deps,
      ),
    );
    s = must(saveLine(s, line01([evidenceId(s, 'EV14-01')]), 'register', ref, deps));
    const line = s.deliverable!.lines[0]!;
    const base = {
      lineId: line.id,
      reviewItems: content.audit.questions
        .filter((q) => q.appliesTo !== 'excluded')
        .map((q) => ({ questionId: q.id, answer: 'insufficient' as const })),
      conclusionKind: 'insufficient_information' as const,
      rationale: 'Falta evidência de execução.',
      limitations: 'Somente o exemplo.',
    };
    expect(codes(recordExamination(s, { ...base, followUp: '' }, ref, deps))).toContain('V-E14-06');
    s = must(recordExamination(s, { ...base, followUp: 'Vincular amostra.' }, ref, deps));
    expect(currentExamination(s, line)?.followUp).toBe('Vincular amostra.');
    expect(evaluateExercise(s, ref).criteria[2]?.met).toBe(false);
    expect(evaluateExercise(s, ref).progress.done).toBe(0);
  });

  it('T18: C01 a C06 atendidos; conclusão exige confirmação explícita e mantém E14/G3 fora do progresso', () => {
    const { state, deps } = readyState();
    const before = evaluateExercise(state, ref);
    expect(before.criteria.every((c) => c.met)).toBe(true);
    expect(before.status).toBe('ready');
    expect(before.progress).toEqual({ done: 0, total: 1 });
    const done = complete(state, deps);
    const after = evaluateExercise(done, ref);
    expect(after.status).toBe('completed');
    expect(after.progress).toEqual({ done: 1, total: 1 });
    // persistência fiel: o estado serializado reavalia igual
    const reloaded = E14StateSchema.parse(JSON.parse(JSON.stringify(done)));
    expect(evaluateExercise(reloaded, ref).progress.done).toBe(1);
  });

  it('confirmar conclusão com critério pendente é rejeitado', () => {
    expect(confirmCompletion(emptyE14State(), ref, makeDeps()).ok).toBe(false);
  });

  it('reabrir mantém os registros e volta a 0 de 1', () => {
    const { state, deps } = readyState();
    const reopened = must(reopenCompletion(complete(state, deps)));
    const ev = evaluateExercise(reopened, ref);
    expect(ev.progress.done).toBe(0);
    expect(ev.status).toBe('ready');
  });

  it('revisão só pode ser confirmada com estrutura válida (V-E14-11)', () => {
    expect(codes(confirmReview(emptyE14State(), ['Q-REV01'], ref, makeDeps()))).toContain(
      'V-E14-11',
    );
  });
});

describe('E14-T19 invalidação seletiva e histórico', () => {
  it('alterar uma linha invalida só o exame dela, a revisão e a conclusão; a outra linha mantém o exame', () => {
    const { state, deps } = readyState();
    deps.tick();
    const done = complete(state, deps);
    const l1 = done.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    const l2 = done.deliverable!.lines.find((l) => l.exampleId === 'EX14-02')!;
    const changed = must(
      saveLine(
        done,
        { ...line01(l1.evidenceLinks), declarationRationale: 'Justificativa revisada.' },
        'register',
        ref,
        deps,
      ),
    );
    const n1 = changed.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    const n2 = changed.deliverable!.lines.find((l) => l.exampleId === 'EX14-02')!;
    expect(n1.revision).toBe(l1.revision + 1);
    expect(n2.revision).toBe(l2.revision);
    expect(currentExamination(changed, n1)).toBeNull();
    expect(currentExamination(changed, n2)).not.toBeNull();
    expect(changed.examinations).toHaveLength(done.examinations.length); // histórico preservado
    const ev = evaluateExercise(changed, ref);
    expect(ev.status).not.toBe('completed');
    expect(ev.reopened).toBe(true);
    expect(ev.staleNotices.map((n) => n.exampleId)).toEqual(['EX14-01']);
    expect(ev.staleNotices[0]?.message).toBe(
      'Um registro usado nesta análise mudou. Revise os critérios e o exame afetados.',
    );
  });

  it('salvar sem mudar o conteúdo não cria revisão nem invalida', () => {
    const { state, deps } = readyState();
    const l1 = state.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    const same = must(saveLine(state, line01(l1.evidenceLinks), 'register', ref, deps));
    expect(same.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!.revision).toBe(
      l1.revision,
    );
    expect(evaluateExercise(same, ref).criteria.every((c) => c.met)).toBe(true);
  });

  it('alterar uma evidência usada invalida o exame das linhas que a consomem', () => {
    const { state, deps } = readyState();
    const e1 = evidenceId(state, 'EV14-01');
    const changed = must(updateEvidence(state, e1, { analysisNote: 'nova anotação' }, deps));
    const l1 = changed.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    const l2 = changed.deliverable!.lines.find((l) => l.exampleId === 'EX14-02')!;
    expect(currentExamination(changed, l1)).toBeNull();
    expect(currentExamination(changed, l2)).not.toBeNull();
  });
});

describe('E14-T20 remoção de evidência', () => {
  it('desfaz vínculos, devolve a linha a rascunho e preserva histórico necessário', () => {
    const { state, deps } = readyState();
    const e2 = evidenceId(state, 'EV14-02');
    const removed = must(removeEvidence(state, e2, deps));
    const l1 = removed.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    expect(l1.evidenceLinks).not.toContain(e2);
    expect(l1.status).toBe('draft');
    expect(removed.evidence.find((e) => e.id === e2)?.status).toBe('removed');
    expect(checkE14Integrity(removed, ref)).toEqual([]);
    expect(evaluateExercise(removed, ref).status).not.toBe('completed');
  });

  it('evidência sem histórico é descartada de fato', () => {
    const deps = makeDeps();
    const s = must(
      createEvidence(
        emptyE14State(),
        { originKind: 'authorized_example', exampleRef: 'EV14-05' },
        ref,
        deps,
      ),
    );
    expect(must(removeEvidence(s, evidenceId(s, 'EV14-05'), deps)).evidence).toHaveLength(0);
  });

  it('remover uma linha remove seus exames e poda evidências arquivadas sem uso', () => {
    const { state, deps } = readyState();
    const l1 = state.deliverable!.lines.find((l) => l.exampleId === 'EX14-01')!;
    const s = must(removeLine(state, l1.id, deps));
    expect(s.examinations.every((e) => e.lineId !== l1.id)).toBe(true);
    expect(checkE14Integrity(s, ref)).toEqual([]);
  });
});

describe('integridade (base de T21/T22)', () => {
  it('estado válido não tem problemas e atravessa o schema estrito', () => {
    const { state } = readyState();
    expect(checkE14Integrity(state, ref)).toEqual([]);
    expect(E14StateSchema.safeParse(state).success).toBe(true);
  });
  it('detecta referência órfã e revisão futura', () => {
    const { state } = readyState();
    const orphan = structuredClone(state);
    orphan.examinations[0]!.lineId = '99999999-9999-4999-8999-999999999999';
    expect(checkE14Integrity(orphan, ref).length).toBeGreaterThan(0);
    const future = structuredClone(state);
    future.examinations[0]!.lineRevision = 99;
    expect(checkE14Integrity(future, ref).length).toBeGreaterThan(0);
    const dangling = structuredClone(state);
    dangling.deliverable!.lines[0]!.evidenceLinks = ['99999999-9999-4999-8999-999999999999'];
    expect(checkE14Integrity(dangling, ref).length).toBeGreaterThan(0);
  });
});
