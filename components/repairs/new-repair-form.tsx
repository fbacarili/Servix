"use client";

import { useActionState, useState } from "react";
import { createRepair } from "@/lib/actions/repairs";
import { CustomerPicker } from "@/components/repairs/customer-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORY_FIELD_CONFIG, DEFAULT_CATEGORY_FIELD_CONFIG } from "@/types/domain";

type Category = { id: string; name: string; slug: string };

export function NewRepairForm({ categories }: { categories: Category[] }) {
  const [state, formAction, pending] = useActionState(createRepair, null);
  const [categoryId, setCategoryId] = useState("");

  const selectedCategory = categories.find((category) => category.id === categoryId);
  const fieldConfig = selectedCategory
    ? (CATEGORY_FIELD_CONFIG[selectedCategory.slug] ?? DEFAULT_CATEGORY_FIELD_CONFIG)
    : DEFAULT_CATEGORY_FIELD_CONFIG;
  const isOther = selectedCategory?.slug === "otro";

  return (
    <form action={formAction} className="space-y-8">
      <section className="space-y-4">
        <h2 className="text-lg font-medium">Cliente</h2>
        <CustomerPicker />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Equipo</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="categoryId">Categoría</Label>
            <Select name="categoryId" value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="categoryId" className="w-full">
                <SelectValue placeholder="Seleccioná una categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isOther && (
            <div className="space-y-2">
              <Label htmlFor="equipmentTypeManual">¿Qué tipo de equipo es?</Label>
              <Input id="equipmentTypeManual" name="equipmentTypeManual" required />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="brand">Marca</Label>
            <Input id="brand" name="brand" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="model">Modelo</Label>
            <Input id="model" name="model" />
          </div>
          {fieldConfig.showSerialNumber && (
            <div className="space-y-2">
              <Label htmlFor="serialNumber">Número de serie</Label>
              <Input id="serialNumber" name="serialNumber" />
            </div>
          )}
          {fieldConfig.showPasswordPattern && (
            <div className="space-y-2">
              <Label htmlFor="passwordPattern">Contraseña / patrón</Label>
              <Input id="passwordPattern" name="passwordPattern" />
            </div>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="accessories">Accesorios entregados</Label>
          <Input id="accessories" name="accessories" placeholder="Cargador, funda, etc." />
        </div>
        <div className="space-y-2">
          <Label htmlFor="physicalCondition">Estado físico</Label>
          <Textarea id="physicalCondition" name="physicalCondition" rows={2} />
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-medium">Falla</h2>
        <div className="space-y-2">
          <Label htmlFor="declaredFault">Falla declarada por el cliente</Label>
          <Textarea id="declaredFault" name="declaredFault" rows={3} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="observations">Observaciones</Label>
          <Textarea id="observations" name="observations" rows={2} />
        </div>
      </section>

      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Creando..." : "Crear reparación"}
      </Button>
    </form>
  );
}
