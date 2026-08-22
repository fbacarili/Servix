"use client";

import { useEffect, useState, useTransition } from "react";
import { searchCustomers } from "@/lib/actions/repairs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

type Customer = { id: string; full_name: string; dni: string | null; phone: string };

export function CustomerPicker() {
  const [mode, setMode] = useState<"search" | "new">("search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [pending, startTransition] = useTransition();

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setResults([]);
    }
  };

  useEffect(() => {
    if (selected || mode !== "search" || query.trim().length < 2) {
      return;
    }

    const timeout = setTimeout(() => {
      startTransition(async () => {
        const data = await searchCustomers(query);
        setResults(data);
      });
    }, 300);

    return () => clearTimeout(timeout);
  }, [query, selected, mode]);

  if (selected) {
    return (
      <div className="space-y-2">
        <Label>Cliente</Label>
        <input type="hidden" name="customerMode" value="existing" />
        <input type="hidden" name="customerId" value={selected.id} />
        <Card>
          <CardContent className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium">{selected.full_name}</p>
              <p className="text-sm text-muted-foreground">
                {selected.phone}
                {selected.dni ? ` · DNI ${selected.dni}` : ""}
              </p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(null)}>
              Cambiar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (mode === "new") {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Cliente nuevo</Label>
          <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setMode("search")}>
            Usar cliente existente
          </Button>
        </div>
        <input type="hidden" name="customerMode" value="new" />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="newCustomerFullName">Nombre completo</Label>
            <Input id="newCustomerFullName" name="newCustomerFullName" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newCustomerPhone">Teléfono</Label>
            <Input id="newCustomerPhone" name="newCustomerPhone" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newCustomerDni">DNI</Label>
            <Input id="newCustomerDni" name="newCustomerDni" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <Label htmlFor="customerSearch">Cliente</Label>
        <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setMode("new")}>
          + Nuevo cliente
        </Button>
      </div>
      <Input
        id="customerSearch"
        placeholder="Buscar por nombre, DNI o teléfono..."
        value={query}
        onChange={(event) => handleQueryChange(event.target.value)}
        autoComplete="off"
      />
      {pending && <p className="text-sm text-muted-foreground">Buscando...</p>}
      {results.length > 0 && (
        <Card>
          <CardContent className="space-y-1 p-1">
            {results.map((customer) => (
              <button
                key={customer.id}
                type="button"
                className="flex w-full flex-col items-start rounded-sm px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => {
                  setSelected(customer);
                  setResults([]);
                }}
              >
                <span className="font-medium">{customer.full_name}</span>
                <span className="text-muted-foreground">
                  {customer.phone}
                  {customer.dni ? ` · DNI ${customer.dni}` : ""}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
