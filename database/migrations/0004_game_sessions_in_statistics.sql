-- Partidas da Arena passam a contar como estudo (minutos e questões) nas estatísticas diárias.
-- Soma única do histórico anterior a esta versão; a partir daqui, cada partida registra os valores ao terminar.
insert into study_statistics (user_id, day, minutes, questions, correct, flashcards, xp)
select gs.user_id, (gs.finished_at at time zone 'America/Sao_Paulo')::date,
       sum(round(gs.duration_seconds / 60.0))::int, sum(gs.correct + gs.wrong)::int, sum(gs.correct)::int, 0, 0
from game_sessions gs
where gs.finished_at is not null
group by 1, 2
on conflict (user_id, day) do update set
  minutes = study_statistics.minutes + excluded.minutes,
  questions = study_statistics.questions + excluded.questions,
  correct = study_statistics.correct + excluded.correct;
