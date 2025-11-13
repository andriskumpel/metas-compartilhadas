import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Target, Users } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useParams, useLocation } from "wouter";
import { APP_TITLE, getLoginUrl } from "@/const";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function SharedChallenge() {
  const { token } = useParams();
  const [, setLocation] = useLocation();

  const challengeQuery = trpc.challenges.getByShareToken.useQuery(
    { token: token || "" },
    { enabled: !!token }
  );

  if (challengeQuery.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (challengeQuery.error || !challengeQuery.data) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-card">
          <div className="container py-4 flex items-center gap-2">
            <Target className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-card-foreground">{APP_TITLE}</h1>
          </div>
        </header>
        <main className="container py-12">
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-destructive mb-4">Desafio não encontrado ou não está público</p>
              <Button onClick={() => setLocation("/")}>Ir para Home</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const challenge = challengeQuery.data;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-card-foreground">{APP_TITLE}</h1>
          </div>
          <Button asChild>
            <a href={getLoginUrl()}>Entrar</a>
          </Button>
        </div>
      </header>

      <main className="container py-8">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">{challenge.title}</CardTitle>
              <CardDescription>
                {format(new Date(challenge.startDate), "dd/MM/yyyy", { locale: ptBR })} -{" "}
                {format(new Date(challenge.endDate), "dd/MM/yyyy", { locale: ptBR })}
              </CardDescription>
              {challenge.description && (
                <p className="text-muted-foreground mt-2">{challenge.description}</p>
              )}
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="w-4 h-4" />
                <span>{challenge.participants.length} participante(s)</span>
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="text-xl font-bold text-foreground mb-4">Metas do Desafio</h2>
            {challenge.goals.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Nenhuma meta adicionada ainda
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {challenge.goals.map((goal: any) => (
                  <Card key={goal.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">{goal.title}</CardTitle>
                      {goal.description && (
                        <CardDescription>{goal.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="py-6 text-center">
              <p className="text-lg font-semibold mb-2">Quer participar deste desafio?</p>
              <p className="text-muted-foreground mb-4">
                Entre no {APP_TITLE} e peça ao criador para te adicionar!
              </p>
              <Button asChild size="lg">
                <a href={getLoginUrl()}>Criar Conta / Entrar</a>
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
