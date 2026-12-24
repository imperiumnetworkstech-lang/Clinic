import { redirect } from 'react-router';
import { logout } from '../../lib/admin-auth.server';
import { requireSameOrigin } from '../../lib/request.server';
import type { Route } from './+types/logout';

export const loader = () => redirect('/admin');

export function action({ request }: Route.ActionArgs) {
  requireSameOrigin(request);
  return logout(request);
}
