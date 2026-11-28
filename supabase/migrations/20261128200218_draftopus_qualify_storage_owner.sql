-- Native Supabase Storage has an owner_id column as well as the Draftopus RPC parameter.
-- Retain the function's grants, signature, current body and every stored project.
do $migration$
declare
  signature regprocedure := 'public.draftopus_cloud_op(text,text,jsonb)'::regprocedure;
  definition text := pg_get_functiondef(signature);
begin
  if position('c.account=owner_id' in definition)>0 then
    execute replace(definition,'c.account=owner_id','c.account=draftopus_cloud_op.owner_id');
  end if;
end
$migration$;
