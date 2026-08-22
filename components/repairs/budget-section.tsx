import { Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BudgetItemDialog } from "@/components/repairs/budget-item-dialog";
import { DeleteItemButton } from "@/components/repairs/delete-item-button";
import { ProfitForm } from "@/components/repairs/profit-form";
import { formatARS } from "@/lib/money";
import { REPAIR_ITEM_TYPE_LABELS, type RepairItemType } from "@/types/domain";

export async function BudgetSection({
  repairId,
  companyId,
  profitAmount,
  totalAmount,
}: {
  repairId: string;
  companyId: string;
  profitAmount: number;
  totalAmount: number;
}) {
  const supabase = await createClient();

  const [{ data: items }, { data: suppliers }] = await Promise.all([
    supabase.from("repair_items").select("*").eq("repair_id", repairId).order("created_at"),
    supabase.from("suppliers").select("id, name").eq("company_id", companyId).order("name"),
  ]);

  const itemsList = items ?? [];
  const suppliersList = suppliers ?? [];
  const itemsTotal = itemsList.reduce((sum, item) => sum + item.charged_amount, 0);
  const supplierNameById = new Map(suppliersList.map((supplier) => [supplier.id, supplier.name]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <BudgetItemDialog
          repairId={repairId}
          suppliers={suppliersList}
          trigger={
            <Button type="button" size="sm">
              <Plus className="size-4" />
              Agregar concepto
            </Button>
          }
        />
      </div>

      {itemsList.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no se cargaron conceptos.</p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Concepto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Cant.</TableHead>
                <TableHead>Importe</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {itemsList.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.description}</TableCell>
                  <TableCell>{REPAIR_ITEM_TYPE_LABELS[item.item_type as RepairItemType]}</TableCell>
                  <TableCell>{item.quantity}</TableCell>
                  <TableCell>{formatARS(item.charged_amount)}</TableCell>
                  <TableCell>
                    {item.item_type === "part" && item.supplier_id ? (supplierNameById.get(item.supplier_id) ?? "—") : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <BudgetItemDialog
                        repairId={repairId}
                        suppliers={suppliersList}
                        item={item}
                        trigger={
                          <Button type="button" variant="ghost" size="icon">
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                      <DeleteItemButton itemId={item.id} repairId={repairId} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex flex-col gap-4 border-t pt-4 sm:flex-row sm:items-end sm:justify-between">
        <ProfitForm repairId={repairId} profitAmount={profitAmount} />
        <div className="text-right">
          <p className="text-sm text-muted-foreground">Repuestos + mano de obra: {formatARS(itemsTotal)}</p>
          <p className="text-lg font-semibold">Total: {formatARS(totalAmount)}</p>
        </div>
      </div>
    </div>
  );
}
