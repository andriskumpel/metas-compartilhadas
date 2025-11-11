import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ArrowLeft, Target, Plus, CheckCircle2, Circle, UserPlus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation, useParams } from "wouter";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { APP_TITLE } from "@/const";
import { format, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";

function GoalCard({ goal, challenge, onToggleCheck, isLoading }: {
  goal: any;
  challenge: any;
  onToggleCheck: (goalId: number) => void;
  isLoading: boolean;
}) {
  const progressQuery = trpc.progress.getGoalProgress.useQuery(
    {
      goalId: goal.id,
      startDate: new Date(challenge.startDate),
      endDate: new Date(challenge.endDate),
    },
    { enabled: !!goal.id }
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{goal.title}</CardTitle>
        {goal.description && (
          <CardDescription>{goal.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {progressQuery.data && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Progresso</span>
              <span>{progressQuery.data.percentage}%</span>
            </div>
            <Progress value={progressQuery.data.percentage} />
            <p className="text-xs text-muted-foreground">
              {progressQuery.data.completed} de {progressQuery.data.total} dias completados
            </p>
          </div>
        )}
        <Button
          variant="outline"
          className="w-full"
          onClick={() => onToggleCheck(goal.id)}
          disabled={isLoading}
        >
          <CheckCircle2 className="w-4 h-4 mr-2" />
          Marcar Hoje
        </Button>
      </CardContent>
    </Card>
  );
}

export default function ChallengeDetail() {
  const { id } = useParams<{ id: string }>();
  const challengeId = parseInt(id || "0");
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDescription, setGoalDescription] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");

  const utils = trpc.useUtils();

  const challengeQuery = trpc.challenges.getById.useQuery(
    { id: challengeId },
    { enabled: isAuthenticated && challengeId > 0 }
  );

  const createGoalMutation = trpc.goals.create.useMutation({
    onSuccess: () => {
      toast.success("Meta criada com sucesso!");
      setShowAddGoal(false);
      setGoalTitle("");
      setGoalDescription("");
      utils.challenges.getById.invalidate({ id: challengeId });
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao criar meta");
    },
  });

  const toggleCheckMutation = trpc.dailyChecks.toggle.useMutation({
    onSuccess: () => {
      toast.success("Check registrado!");
      utils.challenges.getById.invalidate({ id: challengeId });
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao registrar check");
    },
  });

  const inviteMutation = trpc.challenges.addParticipant.useMutation({
    onSuccess: () => {
      toast.success("Convite enviado!");
      setShowInvite(false);
      setInviteEmail("");
      utils.challenges.getById.invalidate({ id: challengeId });
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao enviar convite");
    },
  });

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle) {
      toast.error("Digite um título para a meta");
      return;
    }
    createGoalMutation.mutate({
      challengeId,
      title: goalTitle,
      description: goalDescription || undefined,
    });
  };

  const handleToggleCheck = (goalId: number) => {
    const today = startOfDay(new Date());
    toggleCheckMutation.mutate({
      goalId,
      checkDate: today,
    });
  };

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) {
      toast.error("Digite um email");
      return;
    }
    inviteMutation.mutate({
      challengeId,
      email: inviteEmail,
    });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthenticated) {
    setLocation("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container py-4 flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Target className="w-6 h-6 text-primary" />
          <h1 className="text-xl font-bold text-card-foreground">{APP_TITLE}</h1>
        </div>
      </header>

      <main className="container py-8">
        {challengeQuery.isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {challengeQuery.error && (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-destructive">{challengeQuery.error.message}</p>
            </CardContent>
          </Card>
        )}

        {challengeQuery.data && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl">{challengeQuery.data.title}</CardTitle>
                    <CardDescription>
                      {format(new Date(challengeQuery.data.startDate), "dd/MM/yyyy", { locale: ptBR })} -{" "}
                      {format(new Date(challengeQuery.data.endDate), "dd/MM/yyyy", { locale: ptBR })}
                    </CardDescription>
                  </div>
                  <Dialog open={showInvite} onOpenChange={setShowInvite}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <UserPlus className="w-4 h-4 mr-2" />
                        Convidar
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Convidar Amigo</DialogTitle>
                        <DialogDescription>
                          Digite o email do amigo que você quer convidar
                        </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handleInvite} className="space-y-4">
                        <div>
                          <Label htmlFor="inviteEmail">Email</Label>
                          <Input
                            id="inviteEmail"
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder="amigo@email.com"
                            required
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowInvite(false)}
                            disabled={inviteMutation.isPending}
                          >
                            Cancelar
                          </Button>
                          <Button type="submit" disabled={inviteMutation.isPending}>
                            {inviteMutation.isPending && (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Enviar Convite
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
                {challengeQuery.data.description && (
                  <p className="text-muted-foreground mt-2">{challengeQuery.data.description}</p>
                )}
              </CardHeader>
              <CardContent>
                <div>
                  <h3 className="font-semibold mb-2 text-card-foreground">Participantes</h3>
                  <div className="flex flex-wrap gap-2">
                    {challengeQuery.data.participants.map((p) => (
                      <div
                        key={p.id}
                        className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm"
                      >
                        {p.name || p.email}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-foreground">Minhas Metas</h2>
              <Dialog open={showAddGoal} onOpenChange={setShowAddGoal}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Nova Meta
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Adicionar Meta</DialogTitle>
                    <DialogDescription>
                      Defina uma meta pessoal para este desafio
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddGoal} className="space-y-4">
                    <div>
                      <Label htmlFor="goalTitle">Título *</Label>
                      <Input
                        id="goalTitle"
                        value={goalTitle}
                        onChange={(e) => setGoalTitle(e.target.value)}
                        placeholder="Ex: Correr 5km"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="goalDescription">Descrição</Label>
                      <Textarea
                        id="goalDescription"
                        value={goalDescription}
                        onChange={(e) => setGoalDescription(e.target.value)}
                        placeholder="Detalhes da meta..."
                        rows={3}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowAddGoal(false)}
                        disabled={createGoalMutation.isPending}
                      >
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={createGoalMutation.isPending}>
                        {createGoalMutation.isPending && (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        )}
                        Adicionar
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {challengeQuery.data.goals.filter(g => g.userId === user?.id).length === 0 && (
              <Card>
                <CardContent className="py-12 text-center">
                  <Target className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Você ainda não tem metas neste desafio. Adicione sua primeira meta!
                  </p>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {challengeQuery.data.goals
                .filter(g => g.userId === user?.id)
                .map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    challenge={challengeQuery.data}
                    onToggleCheck={handleToggleCheck}
                    isLoading={toggleCheckMutation.isPending}
                  />
                ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
