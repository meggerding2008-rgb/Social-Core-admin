-- Superadmin may disconnect platform_connections from admin (no token columns in UI).
DROP POLICY IF EXISTS platform_connections_admin_delete ON public.platform_connections;
CREATE POLICY platform_connections_admin_delete
  ON public.platform_connections FOR DELETE TO authenticated
  USING (public.has_platform_role(ARRAY['superadmin']));

GRANT DELETE ON public.platform_connections TO authenticated;