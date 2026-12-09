import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/templatex')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/_authed/templatex"!</div>
}
