import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { nowBrazil } from "@/lib/date";
import { addMonths, format } from "date-fns";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const now = nowBrazil();
  const currentMonth = format(now, "yyyy-MM");

  const installments = await prisma.expense.findMany({
    where: {
      type: "INSTALLMENT",
      active: true,
      remainingInstallments: { gt: 0 },
    },
    include: { payments: true },
  });

  let registered = 0;
  let finalized = 0;

  for (const expense of installments) {
    if (!expense.startDate || !expense.totalInstallments || !expense.installmentValue) continue;

    const start = new Date(expense.startDate);
    const paidMonths = new Set(expense.payments.map((p) => p.referenceMonth));

    for (let i = 0; i < expense.totalInstallments; i++) {
      const refDate = addMonths(start, i);
      const refMonth = format(refDate, "yyyy-MM");

      if (refMonth > currentMonth) break;
      if (paidMonths.has(refMonth)) continue;

      await prisma.payment.create({
        data: {
          expenseId: expense.id,
          value: expense.installmentValue,
          paymentDate: new Date(
            parseInt(refMonth.split("-")[0]),
            parseInt(refMonth.split("-")[1]) - 1,
            expense.dueDay || 15
          ),
          referenceMonth: refMonth,
        },
      });
      registered++;
    }

    const totalPaid = await prisma.payment.count({ where: { expenseId: expense.id } });
    const newRemaining = expense.totalInstallments - totalPaid;

    await prisma.expense.update({
      where: { id: expense.id },
      data: {
        remainingInstallments: Math.max(newRemaining, 0),
        active: newRemaining > 0,
      },
    });

    if (newRemaining <= 0) finalized++;
  }

  return NextResponse.json({
    message: `${registered} pagamento(s) registrado(s), ${finalized} parcela(s) finalizada(s)`,
    registered,
    finalized,
  });
}
