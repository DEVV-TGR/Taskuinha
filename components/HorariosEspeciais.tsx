"use client";

import { useSyncExternalStore } from "react";
import { hojeEmLisboa } from "@/lib/horario";

/*
  O aviso dos horários especiais, por baixo da tabela do horário.

  Os textos chegam já escritos na língua da página — quem os escreve é o
  `components/Encontrar.tsx`, no servidor. Aqui só se decide **quais** se
  mostram.

  ## Porque é que a data se verifica no cliente

  É o mesmo problema das férias (`lib/ferias.ts`): a página é gerada no
  build, e um período que acabou ficava no HTML até alguém fazer um deploy.
  O HTML vem com os períodos que estavam em vigor no build, e o browser tira
  os que já acabaram.
*/

export type AvisoEspecial = {
  /** AAAA-MM-DD, o último dia do período. */
  ate: string;
  nome?: string;
  datas: string;
  /** `null` quando a casa está fechada o período todo. */
  linhas: { dias: string; horas: string | null }[] | null;
};

/* A data não muda de maneira que interesse ouvir enquanto a página está
   aberta — ver `lib/ferias.ts`. */
function semNadaParaOuvir() {
  return () => {};
}

export function HorariosEspeciais({
  avisos,
  titulo,
  encerrado,
  folga,
}: {
  avisos: AvisoEspecial[];
  titulo: string;
  /** O período todo fechado. */
  encerrado: string;
  /** Um dia de folga dentro de um período aberto, como na tabela normal. */
  folga: string;
}) {
  /* No servidor e na hidratação, `""`: passa tudo o que o build deixou. */
  const hoje = useSyncExternalStore(semNadaParaOuvir, () => hojeEmLisboa(), () => "");
  const visiveis = avisos.filter((aviso) => aviso.ate >= hoje);

  if (visiveis.length === 0) return null;

  return (
    <div className="mt-4 border-t border-linha pt-4">
      <h4 className="text-sm font-medium uppercase tracking-wide text-lanterna">{titulo}</h4>
      <ul className="mt-2 space-y-3">
        {visiveis.map((aviso) => (
          <li key={`${aviso.datas}-${aviso.ate}`} className="text-sm leading-relaxed">
            <p className="letra-na-madeira text-osso">
              {aviso.nome ? <strong className="font-medium">{aviso.nome} · </strong> : null}
              {aviso.datas}
            </p>
            {aviso.linhas === null ? (
              <p className="letra-na-madeira text-osso-fraco">{encerrado}</p>
            ) : (
              <dl>
                {aviso.linhas.map((linha) => (
                  <div key={linha.dias} className="flex items-baseline justify-between gap-6">
                    <dt className="text-osso-fraco">{linha.dias}</dt>
                    <dd
                      className="text-osso-fraco"
                      style={{ fontFamily: "var(--font-maquina)" }}
                    >
                      {linha.horas ?? folga}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
