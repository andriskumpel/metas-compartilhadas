import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Loader2, ArrowLeft, Target, Plus, CheckCircle2, Circle, UserPlus, Edit, Trash2, MoreVertical } from "lucide-react";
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
  const [showEditGoal, setShowEditGoal] = useState(false);
  const [showDeleteGoal, setShowDeleteGoal] = useState(false);
  const [editGoalTitle, setEditGoalTitle] = useState("");
  const [editGoalDescription, setEditGoalDescription] = useState("");
  const utils = trpc.useUtils();

  const progressQuery = trpc.progress.getGoalProgress.useQuery(
    {
      goalId: goal.id,
      startDate: new Date(challenge.startDate),
      endDate: new Date(challenge.endDate),
    },
    { enabled: !!goal.id }
  );

  const updateGoalMutation = trpc.goals.update.useMutation({
    onSuccess: () => {
      toast.success("Meta atualizada!");
      setShowEditGoal(false);
      utils.challenges.getById.invalidate({ id: challenge.id });
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar meta");
    },
  });

  const deleteGoalMutation = trpc.goals.delete.useMutation({
    onSuccess: () => {
      toast.success("Meta excluída!");
      utils.challenges.getById.invalidate({ id: challenge.id });
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao excluir meta");
    },
  });

  const handleEditGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editGoalTitle) {
      toast.error("Digite um título");
      return;
    }
    updateGoalMutation.mutate({
      id: goal.id,
      title: editGoalTitle,
      description: editGoalDescription || undefined,
    });
  };

  const handleDeleteGoal = () => {
    deleteGoalMutation.mutate({ id: goal.id });
  };

  const openEditDialog = () => {
    setEditGoalTitle(goal.title);
    setEditGoalDescription(goal.description || "");
    setShowEditGoal(true);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <CardTitle className="text-lg">{goal.title}</CardTitle>
              {goal.description && (
                <CardDescription>{goal.description}</CardDescription>
              )}
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={openEditDialog}>
                  <Edit className="w-4 h-4 mr-2" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => setShowDeleteGoal(true)}
                  className="text-destructive"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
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

      {/* Edit Goal Dialog */}
      <Dialog open={showEditGoal} onOpenChange={setShowEditGoal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Meta</DialogTitle>
            <DialogDescription>
              Atualize as informações da meta
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditGoal} className="space-y-4">
            <div>
              <Label htmlFor="editGoalTitle">Título *</Label>
              <Input
                id="editGoalTitle"
                value={editGoalTitle}
                onChange={(e) => setEditGoalTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="editGoalDescription">Descrição</Label>
              <Textarea
                id="editGoalDescription"
                value={editGoalDescription}
                onChange={(e) => setEditGoalDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditGoal(false)}
                disabled={updateGoalMutation.isPending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={updateGoalMutation.isPending}>
                {updateGoalMutation.isPending && (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                )}
                Salvar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Goal Dialog */}
      <AlertDialog open={showDeleteGoal} onOpenChange={setShowDeleteGoal}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Meta</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta meta? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteGoalMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteGoal}
              disabled={deleteGoalMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteGoalMutation.isPending && (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              )}
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function ChallengeDetail() {
  const { id } = useParams<{ id: string }>();
  const challengeId = parseInt(id || "0");
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  
  const [showAddGoal, setShowAddGoal] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showEditChallenge, setShowEditChallenge] = useState(false);
  const [showDeleteChallenge, setShowDeleteChallenge] = useState(false);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalDescription, setGoalDescription] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [editChallengeTitle, setEditChallengeTitle] = useState("");
  const [editChallengeDescription, setEditChallengeDescription] = useState("");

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

  const updateChallengeMutation = trpc.challenges.update.useMutation({
    onSuccess: () => {
      toast.success("Desafio atualizado!");
      setShowEditChallenge(false);
      utils.challenges.getById.invalidate({ id: challengeId });
      utils.challenges.list.invalidate();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar desafio");
    },
  });

  const deleteChallengeMutation = trpc.challenges.delete.useMutation({
    onSuccess: () => {
      toast.success("Desafio excluído!");
      setLocation("/");
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao excluir desafio");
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

  const handleEditChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editChallengeTitle) {
      toast.error("Digite um título");
      return;
    }
    updateChallengeMutation.mutate({
      id: challengeId,
      title: editChallengeTitle,
      description: editChallengeDescription || undefined,
    });
  };

  const handleDeleteChallenge = () => {
    deleteChallengeMutation.mutate({ id: challengeId });
  };

  const openEditDialog = () => {
    if (challengeQuery.data) {
      setEditChallengeTitle(challengeQuery.data.title);
      setEditChallengeDescription(challengeQuery.data.description || "");
      setShowEditChallenge(true);
    }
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
                  <div className="flex gap-2">
                    {challengeQuery.data.createdBy === user?.id && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={openEditDialog}>
                            <Edit className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => setShowDeleteChallenge(true)}
                            className="text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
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

            {/* Edit Challenge Dialog */}
            <Dialog open={showEditChallenge} onOpenChange={setShowEditChallenge}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Editar Desafio</DialogTitle>
                  <DialogDescription>
                    Atualize as informações do desafio
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleEditChallenge} className="space-y-4">
                  <div>
                    <Label htmlFor="editTitle">Título *</Label>
                    <Input
                      id="editTitle"
                      value={editChallengeTitle}
                      onChange={(e) => setEditChallengeTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="editDescription">Descrição</Label>
                    <Textarea
                      id="editDescription"
                      value={editChallengeDescription}
                      onChange={(e) => setEditChallengeDescription(e.target.value)}
                      rows={3}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowEditChallenge(false)}
                      disabled={updateChallengeMutation.isPending}
                    >
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={updateChallengeMutation.isPending}>
                      {updateChallengeMutation.isPending && (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      )}
                      Salvar
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>

            {/* Delete Challenge Dialog */}
            <AlertDialog open={showDeleteChallenge} onOpenChange={setShowDeleteChallenge}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Excluir Desafio</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja excluir este desafio? Esta ação não pode ser desfeita e todos os dados relacionados serão perdidos.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={deleteChallengeMutation.isPending}>
                    Cancelar
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteChallenge}
                    disabled={deleteChallengeMutation.isPending}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    {deleteChallengeMutation.isPending && (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    )}
                    Excluir
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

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
