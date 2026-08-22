import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NewRepairForm } from "@/components/repairs/new-repair-form";

export default async function NewRepairPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase
    .from("equipment_categories")
    .select("id, name, slug")
    .order("name");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-semibold">Nueva reparación</h1>
      <Card>
        <CardHeader>
          <CardTitle>Datos de ingreso</CardTitle>
        </CardHeader>
        <CardContent>
          <NewRepairForm categories={categories ?? []} />
        </CardContent>
      </Card>
    </div>
  );
}
