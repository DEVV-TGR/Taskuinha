"use client";

import { useActionState, useState } from "react";
import { Campo } from "@/components/painel/Campo";
import { Aviso } from "@/components/painel/Aviso";
import { EstadoDaGravacao } from "@/components/painel/EstadoDaGravacao";
import { CtaBotao } from "@/components/Cta";
import { gravarCasa, type EstadoDaCasa } from "@/app/painel/casa/accoes";
import { dias, type Dia, type EntradaDeHorario, type PeriodoEspecial } from "@/lib/horario";

/*
  Os contactos e o horário.

  É o ecrã pequeno, e foi construído primeiro de propósito: exercita a volta
  completa — ler do GitHub, editar, validar, gravar, esperar pelo deploy — com
  meia dúzia de campos em vez de com cento e cinquenta e quatro pratos.
*/

/* Exportado para o `app/painel/casa/page.tsx` não ter uma segunda cópia. */
export type Casa = {
  telefone: { mostrar: string; tel: string };
  morada: { rua: string; codigoPostal: string; localidade: string; concelho: string };
  horario: EntradaDeHorario[];
  /* Opcional: um `casa.json` de antes dos horários especiais não o tem. */
  periodos?: PeriodoEspecial[];
  links: Record<string, string>;
};

const nomeDaLingua = { en: "Inglês", fr: "Francês", es: "Espanhol" } as const;

const nomeDoDia: Record<Dia, string> = {
  segunda: "Segunda",
  terca: "Terça",
  quarta: "Quarta",
  quinta: "Quinta",
  sexta: "Sexta",
  sabado: "Sábado",
  domingo: "Domingo",
};

const nomeDaLigacao: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tripadvisor: "TripAdvisor",
  restaurantGuru: "Restaurant Guru",
};

export function EditorDaCasa({ inicial, sha }: { inicial: Casa; sha: string }) {
  const [casa, setCasa] = useState<Casa>(inicial);
  const [estado, accao, aGravar] = useActionState<EstadoDaCasa, FormData>(
    gravarCasa,
    { tipo: "parado" },
  );

  /*
    O JSON inteiro vai num campo escondido em vez de trinta campos com `name`.
    O ecrã trabalha sobre um objecto, a acção valida esse mesmo objecto, e não
    há uma terceira forma no meio para se desencontrar das outras duas.
  */
  function mudar(caminho: (c: Casa) => void) {
    setCasa((anterior) => {
      const copia = structuredClone(anterior);
      caminho(copia);
      return copia;
    });
  }

  return (
    <form action={accao} className="space-y-8">
      <input type="hidden" name="sha" value={sha} />
      <input type="hidden" name="casa" value={JSON.stringify(casa)} />

      {estado.tipo === "erro" ? <Aviso tom="mau">{estado.mensagem}</Aviso> : null}

      {estado.tipo === "problemas" ? (
        <Aviso tom="mau">
          <strong>Isto não pode ser gravado assim:</strong>
          <span className="mt-2 block space-y-1">
            {estado.lista.map((problema) => (
              <span key={problema} className="block">
                · {problema}
              </span>
            ))}
          </span>
        </Aviso>
      ) : null}

      {estado.tipo === "gravado" ? (
        <EstadoDaGravacao commit={estado.commit} endereco={estado.endereco} />
      ) : null}

      <section className="space-y-4">
        <h2 className="text-sm font-medium uppercase tracking-wide text-lanterna">
          Telefone
        </h2>
        <Campo
          etiqueta="Como aparece no site"
          value={casa.telefone.mostrar}
          onChange={(e) => mudar((c) => void (c.telefone.mostrar = e.target.value))}
          inputMode="tel"
        />
        <Campo
          etiqueta="Número que o telemóvel marca"
          ajuda="Com indicativo e sem espaços. É o que o botão «Reservar mesa» marca."
          value={casa.telefone.tel}
          onChange={(e) => mudar((c) => void (c.telefone.tel = e.target.value))}
          inputMode="tel"
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-medium uppercase tracking-wide text-lanterna">
          Morada
        </h2>
        <Campo
          etiqueta="Rua"
          value={casa.morada.rua}
          onChange={(e) => mudar((c) => void (c.morada.rua = e.target.value))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Código postal"
            value={casa.morada.codigoPostal}
            onChange={(e) => mudar((c) => void (c.morada.codigoPostal = e.target.value))}
          />
          <Campo
            etiqueta="Localidade"
            value={casa.morada.localidade}
            onChange={(e) => mudar((c) => void (c.morada.localidade = e.target.value))}
          />
        </div>
        <Campo
          etiqueta="Concelho"
          value={casa.morada.concelho}
          onChange={(e) => mudar((c) => void (c.morada.concelho = e.target.value))}
        />
        {/*
          O ponto no mapa não está aqui, e é deliberado: as coordenadas, o mapa
          e o link do «Como chegar» são três cópias do mesmo par de números e
          vivem no lib/site.ts. Uma casa não muda de sítio; uma rua pode mudar
          de nome.
        */}
        <Aviso tom="nota">
          O ponto no mapa não se muda aqui. A casa não muda de sítio — se a rua
          mudar de nome, é preciso mexer no código.
        </Aviso>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-lanterna">
          Horário
        </h2>
        <TabelaDeDias
          horario={casa.horario}
          prefixo=""
          mudarDia={(i, entrada) => mudar((c) => void (c.horario[i] = entrada))}
        />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-sm font-medium uppercase tracking-wide text-lanterna">
            Horários especiais
          </h2>
          <p className="mt-1 text-sm text-osso-fraco">
            De uma data a outra, um horário diferente: o de verão, o do Natal, as
            férias. No site aparece por baixo do horário normal, desde que se
            publica até ao fim do último dia, e depois desaparece sozinho.
          </p>
        </div>

        {(casa.periodos ?? []).map((periodo, p) => {
          const fechado = periodo.horario.every((e) => e.fechado === true);
          const numero = p + 1;

          return (
            <fieldset
              key={p}
              className="space-y-4 rounded-[var(--radius-card)] border border-linha p-4"
            >
              <legend className="px-1 text-sm font-medium text-osso">
                Horário especial nº {numero}
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta="De"
                  type="date"
                  value={periodo.de}
                  onChange={(e) => mudar((c) => void (c.periodos![p].de = e.target.value))}
                />
                <Campo
                  etiqueta="Até (inclusive)"
                  type="date"
                  value={periodo.ate}
                  min={periodo.de || undefined}
                  onChange={(e) => mudar((c) => void (c.periodos![p].ate = e.target.value))}
                />
              </div>

              <Campo
                etiqueta="Nome (opcional)"
                ajuda="Por exemplo «Verão» ou «Férias». Aparece antes das datas."
                value={periodo.nome?.pt ?? ""}
                maxLength={80}
                onChange={(e) =>
                  mudar((c) => {
                    const alvo = c.periodos![p];
                    alvo.nome = e.target.value === "" ? undefined : { ...alvo.nome, pt: e.target.value };
                  })
                }
              />

              {/*
                As traduções só aparecem com um nome em português: um `Texto`
                sem `pt` não é válido, e sem tradução cada língua mostra o
                português (ver lib/texto.ts).
              */}
              {periodo.nome ? (
                <details className="rounded-[var(--radius-card)] border border-linha px-3 py-2">
                  <summary className="min-h-11 cursor-pointer content-center text-sm text-osso-fraco">
                    Nome noutras línguas
                  </summary>
                  <div className="space-y-3 pb-2 pt-2">
                    {(["en", "fr", "es"] as const).map((l) => (
                      <Campo
                        key={l}
                        etiqueta={nomeDaLingua[l]}
                        ajuda={l === "en" ? "Em branco, aparece o português." : undefined}
                        value={periodo.nome?.[l] ?? ""}
                        maxLength={80}
                        onChange={(e) =>
                          mudar((c) => {
                            const nome = c.periodos![p].nome;
                            if (!nome) return;
                            if (e.target.value === "") delete nome[l];
                            else nome[l] = e.target.value;
                          })
                        }
                      />
                    ))}
                  </div>
                </details>
              ) : null}

              <label className="flex min-h-11 items-center gap-2 text-sm text-osso">
                <input
                  type="checkbox"
                  checked={fechado}
                  onChange={(e) =>
                    mudar((c) => {
                      c.periodos![p].horario = e.target.checked
                        ? dias.map((dia) => ({ dia, fechado: true }))
                        : structuredClone(c.horario);
                    })
                  }
                  className="h-5 w-5 accent-[var(--lanterna)]"
                />
                Fechado o período todo (férias)
              </label>

              {fechado ? null : (
                <TabelaDeDias
                  horario={periodo.horario}
                  prefixo={`Horário especial nº ${numero}, `}
                  mudarDia={(i, entrada) =>
                    mudar((c) => void (c.periodos![p].horario[i] = entrada))
                  }
                />
              )}

              <button
                type="button"
                onClick={() => mudar((c) => void c.periodos!.splice(p, 1))}
                className="min-h-11 text-sm text-osso-fraco underline underline-offset-4 hover:text-osso"
              >
                Apagar este horário especial
              </button>
            </fieldset>
          );
        })}

        <button
          type="button"
          onClick={() =>
            mudar((c) => {
              /* Começa com o horário normal: quase sempre muda só um ou dois dias. */
              (c.periodos ??= []).push({ de: "", ate: "", horario: structuredClone(c.horario) });
            })
          }
          className="min-h-11 w-full rounded-[var(--radius-card)] border border-dashed border-linha px-3 text-sm text-osso hover:border-lanterna"
        >
          + Acrescentar horário especial
        </button>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-medium uppercase tracking-wide text-lanterna">
          Redes e sítios
        </h2>
        {Object.keys(casa.links).map((chave) => (
          <Campo
            key={chave}
            etiqueta={nomeDaLigacao[chave] ?? chave}
            value={casa.links[chave]}
            onChange={(e) => mudar((c) => void (c.links[chave] = e.target.value))}
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
          />
        ))}
      </section>

      <div className="sticky bottom-0 -mx-4 border-t border-linha bg-breu-fundo px-4 py-3">
        <CtaBotao type="submit" disabled={aGravar} className="w-full">
          {aGravar ? "A gravar…" : "Publicar"}
        </CtaBotao>
      </div>
    </form>
  );
}

/*
  Os sete dias, com folga ou horas. O horário normal e cada horário especial
  usam a mesma tabela; o `prefixo` distingue os rótulos para o leitor de ecrã
  ("Horário especial nº 1, Terça, abre").
*/
function TabelaDeDias({
  horario,
  prefixo,
  mudarDia,
}: {
  horario: EntradaDeHorario[];
  prefixo: string;
  mudarDia: (i: number, entrada: EntradaDeHorario) => void;
}) {
  return (
    <ul className="space-y-2">
      {dias.map((dia, i) => {
        const entrada = horario[i];
        const fechado = entrada.fechado === true;

        return (
          <li
            key={dia}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-card)] border border-linha bg-breu-fundo px-3 py-2"
          >
            <span className="w-20 shrink-0 text-sm text-osso">{nomeDoDia[dia]}</span>

            <label className="flex min-h-11 shrink-0 items-center gap-2 text-sm text-osso-fraco">
              <input
                type="checkbox"
                checked={fechado}
                onChange={(e) =>
                  mudarDia(
                    i,
                    e.target.checked
                      ? { dia, fechado: true }
                      : { dia, abre: "10:00", fecha: "23:00" },
                  )
                }
                aria-label={`${prefixo}${nomeDoDia[dia]}, folga`}
                className="h-5 w-5 accent-[var(--lanterna)]"
              />
              Folga
            </label>

            {entrada.fechado ? null : (
              <span className="flex items-center gap-2">
                <input
                  type="time"
                  value={entrada.abre}
                  onChange={(e) => mudarDia(i, { ...entrada, abre: e.target.value })}
                  aria-label={`${prefixo}${nomeDoDia[dia]}, abre`}
                  className="min-h-11 rounded-[var(--radius-card)] border border-linha bg-breu px-2 text-base text-osso focus:border-lanterna focus:outline-none"
                  style={{ fontFamily: "var(--font-maquina)" }}
                />
                <span className="text-osso-fraco">às</span>
                <input
                  type="time"
                  value={entrada.fecha}
                  onChange={(e) => mudarDia(i, { ...entrada, fecha: e.target.value })}
                  aria-label={`${prefixo}${nomeDoDia[dia]}, fecha`}
                  className="min-h-11 rounded-[var(--radius-card)] border border-linha bg-breu px-2 text-base text-osso focus:border-lanterna focus:outline-none"
                  style={{ fontFamily: "var(--font-maquina)" }}
                />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
