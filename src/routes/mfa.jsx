import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/mfa')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/mfa"!</div>
}
