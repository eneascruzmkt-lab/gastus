"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDarkMode } from "@/components/providers";
import { CsvImportExport } from "@/components/csv-import-export";

interface Person {
  id: string;
  name: string;
  income: number;
}

export default function ConfiguracoesPage() {
  const [ntfyTopic, setNtfyTopic] = useState("");
  const [notifyDaysBefore, setNotifyDaysBefore] = useState(3);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const { dark, toggle } = useDarkMode();

  const [persons, setPersons] = useState<Person[]>([]);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [savingPerson, setSavingPerson] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/configuracoes").then((res) => (res.ok ? res.json() : null)),
      fetch("/api/pessoas").then((res) => (res.ok ? res.json() : [])),
    ])
      .then(([config, people]) => {
        if (config) {
          setNtfyTopic(config.ntfyTopic || "");
          setNotifyDaysBefore(config.notifyDaysBefore ?? 3);
        }
        setPersons(people || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSavePerson(person: Person) {
    setSavingPerson(true);
    try {
      const res = await fetch(`/api/pessoas/${person.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: person.name, income: person.income }),
      });
      if (res.ok) {
        const updated = await res.json();
        setPersons((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        setEditingPerson(null);
      }
    } finally {
      setSavingPerson(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setSuccessMsg("");

    try {
      const res = await fetch("/api/configuracoes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ntfyTopic: ntfyTopic.trim(),
          notifyDaysBefore,
          darkMode: dark,
        }),
      });

      if (res.ok) {
        setSuccessMsg("Configurações salvas com sucesso!");
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto">
        <p className="text-gray-500 dark:text-gastus-text-secondary">Carregando...</p>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-gastus-text mb-6">
        Configurações
      </h1>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="p-6 rounded-xl bg-gastus-light-card dark:bg-gastus-card border border-gastus-light-border dark:border-gastus-border space-y-5">
          <Input
            label="Tópico Ntfy"
            value={ntfyTopic}
            onChange={(e) => setNtfyTopic(e.target.value)}
            placeholder="Ex: meu-topico-gastus"
          />

          <Input
            label="Dias de antecedência"
            type="number"
            min={1}
            max={30}
            value={notifyDaysBefore}
            onChange={(e) => setNotifyDaysBefore(Number(e.target.value))}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gastus-text-secondary mb-2">
              Modo escuro
            </label>
            <button
              type="button"
              onClick={toggle}
              className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
                dark
                  ? "bg-veridian-500"
                  : "bg-gray-300 dark:bg-gray-700"
              }`}
              aria-label="Alternar modo escuro"
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                  dark ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {successMsg && (
          <p className="text-sm font-medium text-veridian-600 dark:text-veridian-400">
            {successMsg}
          </p>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? "Salvando..." : "Salvar"}
        </Button>
      </form>

      <hr className="border-gastus-light-border dark:border-gastus-border my-8" />

      <h2 className="text-xl font-bold text-gray-900 dark:text-gastus-text mb-4">
        Pessoas
      </h2>

      <div className="space-y-3 mb-8">
        {persons.map((person) => (
          <div
            key={person.id}
            className="p-4 rounded-xl bg-gastus-light-card dark:bg-gastus-card border border-gastus-light-border dark:border-gastus-border"
          >
            {editingPerson?.id === person.id ? (
              <div className="space-y-3">
                <Input
                  label="Nome"
                  value={editingPerson.name}
                  onChange={(e) =>
                    setEditingPerson({ ...editingPerson, name: e.target.value })
                  }
                />
                <Input
                  label="Renda mensal (R$)"
                  type="number"
                  min={0}
                  step={0.01}
                  value={editingPerson.income}
                  onChange={(e) =>
                    setEditingPerson({
                      ...editingPerson,
                      income: Number(e.target.value),
                    })
                  }
                />
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleSavePerson(editingPerson)}
                    disabled={savingPerson}
                  >
                    {savingPerson ? "Salvando..." : "Salvar"}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => setEditingPerson(null)}
                  >
                    Cancelar
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900 dark:text-gastus-text">
                    {person.name}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gastus-text-secondary">
                    Renda: R$ {person.income.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  onClick={() => setEditingPerson({ ...person })}
                >
                  Editar
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>

      <hr className="border-gastus-light-border dark:border-gastus-border my-8" />

      <CsvImportExport />
    </div>
  );
}
