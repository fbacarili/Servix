import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { PaymentDialog } from "@/components/repairs/payment-dialog";
import { DeletePaymentButton } from "@/components/repairs/delete-payment-button";
import { formatARS } from "@/lib/money";
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/domain";

export async function PaymentsSection({
  repairId,
  totalAmount,
  totalPaid,
  balance,
}: {
  repairId: string;
  totalAmount: number;
  totalPaid: number;
  balance: number;
}) {
  const supabase = await createClient();
  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .eq("repair_id", repairId)
    .order("payment_date", { ascending: false });

  const list = payments ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <PaymentDialog
          repairId={repairId}
          trigger={
            <Button type="button" size="sm">
              <Plus className="size-4" />
              Registrar pago
            </Button>
          }
        />
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no se registraron pagos.</p>
      ) : (
        <div className="space-y-2">
          {list.map((payment) => (
            <div
              key={payment.id}
              className="flex items-center justify-between border-b pb-2 text-sm last:border-0 last:pb-0"
            >
              <div>
                <p className="font-medium">{formatARS(payment.amount)}</p>
                <p className="text-muted-foreground">
                  {PAYMENT_METHOD_LABELS[payment.payment_method as PaymentMethod]} ·{" "}
                  {new Date(payment.payment_date).toLocaleDateString("es-AR")}
                  {payment.notes ? ` · ${payment.notes}` : ""}
                </p>
              </div>
              <DeletePaymentButton paymentId={payment.id} repairId={repairId} />
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1 border-t pt-4 text-right text-sm">
        <p className="text-muted-foreground">Total: {formatARS(totalAmount)}</p>
        <p className="text-muted-foreground">Abonado: {formatARS(totalPaid)}</p>
        <p className="text-lg font-semibold">
          {balance > 0
            ? `Saldo pendiente: ${formatARS(balance)}`
            : balance < 0
              ? `Saldo a favor: ${formatARS(Math.abs(balance))}`
              : "Saldo: $0"}
        </p>
      </div>
    </div>
  );
}
