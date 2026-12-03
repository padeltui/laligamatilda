-- Liga suiza: añade las franjas del martes (mañana y tarde), el martes siguiente al fin de semana.
-- Solo amplía los valores permitidos: no borra ni modifica la disponibilidad ni los partidos existentes.

do $$
declare
  r record;
begin
  -- Quita las restricciones antiguas de franja (sea cual sea su nombre) en las dos tablas.
  for r in
    select conrelid::regclass as tabla, conname
    from pg_constraint
    where contype = 'c'
      and conrelid in ('public.disponibilidad'::regclass, 'public.partidos'::regclass)
      and pg_get_constraintdef(oid) like '%franja%'
      and pg_get_constraintdef(oid) like '%sab_manana%'
  loop
    execute format('alter table %s drop constraint %I', r.tabla, r.conname);
  end loop;
end;
$$;

alter table public.disponibilidad add constraint disponibilidad_franja_check
  check (franja in ('sab_manana', 'sab_tarde', 'dom_manana', 'dom_tarde', 'mar_manana', 'mar_tarde'));

alter table public.partidos add constraint partidos_franja_check
  check (franja in ('sab_manana', 'sab_tarde', 'dom_manana', 'dom_tarde', 'mar_manana', 'mar_tarde'));
