import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PhasePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <Card>
        <CardHeader>
          <CardTitle>Próximamente</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Esta sección se implementa en la {phase}.</p>
        </CardContent>
      </Card>
    </div>
  );
}
