# Metas Compartilhadas - TODO

## Backend & Database
- [x] Criar tabela de desafios (challenges) com título, descrição, data início/fim
- [x] Criar tabela de participantes (challenge_participants) para vincular usuários aos desafios
- [x] Criar tabela de metas (goals) vinculadas a desafios
- [x] Criar tabela de checks diários (daily_checks) para registrar conclusão de metas
- [x] Implementar API para criar desafios
- [x] Implementar API para convidar amigos para desafios
- [x] Implementar API para listar desafios do usuário
- [x] Implementar API para adicionar metas a um desafio
- [x] Implementar API para registrar check diário de uma meta
- [x] Implementar API para visualizar progresso de um desafio

## Frontend
- [x] Definir paleta de cores e estilo minimalista
- [x] Criar página inicial (Home) com lista de desafios
- [x] Criar página de criação de novo desafio
- [x] Criar página de detalhes do desafio com lista de metas
- [x] Implementar componente de visualização de progresso
- [x] Implementar sistema de check diário (botão/toggle)
- [x] Adicionar navegação entre páginas
- [x] Implementar estados de loading e erro
- [x] Adicionar feedback visual para ações (toasts)

## UX & Polimento
- [x] Testar fluxo completo de criação de desafio
- [x] Testar compartilhamento e visualização entre usuários
- [x] Testar sistema de checks diários
- [x] Verificar responsividade mobile
- [x] Adicionar estados vazios (sem desafios, sem metas)

## Logo Moderna
- [x] Gerar logo criativa para geração Z
- [x] Atualizar APP_LOGO no código

## Mudança de Nome
- [x] Atualizar VITE_APP_TITLE para "mais que amigos, friends"

## Correção de Erros
- [x] Corrigir erro de tRPC retornando HTML ao invés de JSON

## Barras de Progresso
- [x] Adicionar cálculo de progresso baseado em checks diários
- [x] Implementar componente de barra de progresso
- [x] Adicionar barra de progresso nos cards de desafios
- [x] Adicionar barra de progresso nos cards de metas

## Correção de Erro tRPC
- [x] Corrigir erro de tRPC retornando HTML nas queries de progresso

## Editar e Excluir
- [x] Adicionar API para editar desafios
- [x] Adicionar API para excluir desafios
- [x] Adicionar API para editar metas
- [x] Adicionar API para excluir metas
- [x] Adicionar UI de edição de desafios
- [x] Adicionar UI de exclusão de desafios
- [x] Adicionar UI de edição de metas
- [x] Adicionar UI de exclusão de metas

## Compartilhamento Social
- [x] Adicionar campo shareToken ao schema de desafios
- [x] Criar API para gerar token de compartilhamento
- [x] Criar API pública para visualizar desafio por token
- [x] Criar página pública de visualização de desafio
- [x] Adicionar botão de compartilhamento no desafio
- [x] Adicionar botões de redes sociais (WhatsApp, Twitter, Facebook)
- [x] Implementar cópia de link para área de transferência

## Correção de Convites
- [x] Investigar erro no envio de convites
- [x] Corrigir funcionalidade de convites

## Melhoria de Interface de Check Diário
- [x] Melhorar botão de marcar meta como concluída
- [x] Adicionar calendário visual mostrando dias completados
- [x] Implementar visualização de histórico de checks

## Configuração de Fuso Horário
- [x] Configurar timezone de São Paulo no backend
- [x] Atualizar formatação de datas no frontend para usar timezone correto
- [x] Garantir que checks diários usem data local de São Paulo

## Atualização de Calendários
- [x] Atualizar calendários visuais para usar timezone de São Paulo
- [x] Garantir que "hoje" seja calculado corretamente no frontend
