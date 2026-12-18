import { NextResponse } from "next/server";
import { processInstallments } from "@/lib/cron-parcelas";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { registered, finalized } = await processInstallments();

  return NextResponse.json({
    message: `${registered} pagamento(s) registrado(s), ${finalized} parcela(s) finalizada(s)`,
    registered,
    finalized,
  });
}
