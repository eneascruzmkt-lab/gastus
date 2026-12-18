export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const cron = await import("node-cron");
    const { processInstallments } = await import("@/lib/cron-parcelas");

    // Roda no dia 15 de todo mês às 10:00 (horário de Brasília, UTC-3 = 13:00 UTC)
    cron.default.schedule("0 13 15 * *", async () => {
      try {
        const result = await processInstallments();
        console.log(`[CRON] Parcelas: ${result.registered} registrado(s), ${result.finalized} finalizado(s)`);
      } catch (err) {
        console.error("[CRON] Erro ao processar parcelas:", err);
      }
    });

    console.log("[CRON] Agendamento de parcelas ativo (dia 15, 10h BRT)");
  }
}
