import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Simple stub for modules scheduled in later phases. */
export function Placeholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{phase}</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Coming soon</CardTitle></CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          The {title} module is scaffolded on the backend. The full UI lands in {phase}.
        </CardContent>
      </Card>
    </div>
  );
}
