import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: RouteComponent,
  staticData: {
    title: 'Home',
  }
})

function RouteComponent() {
  return <div>Dashboard</div>
}
