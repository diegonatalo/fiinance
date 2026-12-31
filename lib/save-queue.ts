import { saveWait, type FinalResult, type SaveWait } from "@/lib/data/save-result";

export type SaveQueueState = {
  /** mudanças que ainda não chegaram ao banco: a que está indo e as da fila */
  pending: number;
  /** por que a primeira da fila não foi salva; null quando nada falhou */
  failure: SaveWait | null;
  /** há um envio em andamento */
  sending: boolean;
};

type Save = { run: () => Promise<unknown>; onResult: (result: FinalResult) => void };

/**
 * Fila das gravações em segundo plano: vão ao banco uma de cada vez e na ordem em que
 * aconteceram. A que falha fica na frente da fila, com as seguintes esperando por ela, até
 * dar certo: `retry` (o botão ou a volta da conexão) e qualquer mudança nova tentam de novo.
 * Nada sai da fila sem uma resposta final do servidor. Como a resposta pode se perder depois
 * de o banco gravar, as ações aceitam a mesma mudança duas vezes sem gravar de novo.
 */
export const createSaveQueue = (onChange: (state: SaveQueueState) => void) => {
  const queue: Save[] = [];
  let failure: SaveWait | null = null;
  let sending = false;

  const emit = () => onChange({ pending: queue.length, failure, sending });

  const drain = async () => {
    sending = true;
    emit();
    while (queue.length > 0) {
      const { run, onResult } = queue[0];
      let result: unknown;
      try {
        result = await run();
      } catch (error) {
        console.error(error);
      }
      failure = saveWait(result);
      if (failure) break;
      queue.shift();
      onResult(result as FinalResult);
      emit();
    }
    sending = false;
    emit();
  };

  let running = Promise.resolve();
  /** Envia a fila, ou espera o envio que já está em andamento. */
  const send = () => {
    if (!sending && queue.length > 0) running = drain();
    return running;
  };

  return {
    enqueue(run: Save["run"], onResult: Save["onResult"]) {
      queue.push({ run, onResult });
      emit();
      void send();
    },
    retry: () => void send(),
    /** Tenta salvar tudo agora; diz se a fila ficou vazia. */
    flush: async () => {
      await send();
      return queue.length === 0;
    },
    /** Desiste do que ainda não foi salvo (a pessoa escolheu sair assim mesmo). */
    discard: () => {
      queue.length = 0;
      failure = null;
      emit();
    },
  };
};
