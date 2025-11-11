import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Loader2, Plus, Target, Moon, Sun } from "lucide-react";
import { APP_LOGO, APP_TITLE, getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useTheme } from "@/contexts/ThemeContext";

function ChallengeCard({ challenge }: { challenge: any }) {
  const [, setLocation] = useLocation();
  const progressQuery = trpc.progress.getChallengeProgress.useQuery(
    { challengeId: challenge.id },
    { enabled: !!challenge.id }
  );

  return (
    <Card
      className="cursor-pointer hover:shadow-lg transition-shadow"
      onClick={() => setLocation(`/challenge/${challenge.id}`)}
    >
      <CardHeader>
        <CardTitle className="text-card-foreground">{challenge.title}</CardTitle>
        <CardDescription>
          {format(new Date(challenge.startDate), "dd/MM/yyyy", { locale: ptBR })} -{" "}
          {format(new Date(challenge.endDate), "dd/MM/yyyy", { locale: ptBR })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {challenge.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {challenge.description}
          </p>
        )}
        {progressQuery.data && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progresso</span>
              <span>{progressQuery.data.percentage}%</span>
            </div>
            <Progress value={progressQuery.data.percentage} />
            <p className="text-xs text-muted-foreground">
              {progressQuery.data.completed} de {progressQuery.data.total} checks completados
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();
  
  const challengesQuery = trpc.challenges.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
        <div className="text-center max-w-md">
          <Target className="w-16 h-16 mx-auto mb-4 text-primary" />
          <h1 className="text-4xl font-bold mb-2 text-foreground">{APP_TITLE}</h1>
          <p className="text-muted-foreground mb-8">
            Crie desafios, compartilhe metas e acompanhe o progresso com seus amigos
          </p>
          <Button asChild size="lg">
            <a href={getLoginUrl()}>Entrar</a>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold text-card-foreground">{APP_TITLE}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <span className="text-sm text-muted-foreground">{user?.name}</span>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-foreground">Meus Desafios</h2>
          <Button onClick={() => setLocation("/create")}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Desafio
          </Button>
        </div>

        {challengesQuery.isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {challengesQuery.data && challengesQuery.data.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">
                Você ainda não tem desafios. Crie seu primeiro desafio!
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {challengesQuery.data?.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>
      </main>
    </div>
  );
}
