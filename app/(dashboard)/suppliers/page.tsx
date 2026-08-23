import { Plus, Pencil } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SupplierDialog } from "@/components/suppliers/supplier-dialog";
import { DeleteSupplierButton } from "@/components/suppliers/delete-supplier-button";
import { enforceCompanyAdmin } from "@/lib/team-access";

export default async function SuppliersPage() {
  await enforceCompanyAdmin();

  const supabase = await createClient();
  const { data: suppliers } = await supabase.from("suppliers").select("*").order("name");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Proveedores</h1>
        <SupplierDialog
          trigger={
            <Button>
              <Plus className="size-4" />
              Nuevo proveedor
            </Button>
          }
        />
      </div>

      {!suppliers || suppliers.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Todavía no cargaste proveedores.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {suppliers.map((supplier) => (
            <Card key={supplier.id}>
              <CardContent className="flex items-center justify-between gap-2 py-4">
                <div>
                  <p className="font-medium">{supplier.name}</p>
                  {supplier.contact_phone && (
                    <p className="text-sm text-muted-foreground">{supplier.contact_phone}</p>
                  )}
                  {supplier.notes && <p className="text-sm text-muted-foreground">{supplier.notes}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <SupplierDialog
                    supplier={supplier}
                    trigger={
                      <Button type="button" variant="ghost" size="icon">
                        <Pencil className="size-4" />
                      </Button>
                    }
                  />
                  <DeleteSupplierButton supplierId={supplier.id} supplierName={supplier.name} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
