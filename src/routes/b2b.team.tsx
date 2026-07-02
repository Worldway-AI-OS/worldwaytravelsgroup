import { createFileRoute } from "@tanstack/react-router";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/b2b/team")({ component: Team });

const TEAM = [
  { name: "Priya Nair", email: "priya@acme.co", role: "Traveler",  trips: 6 },
  { name: "David Kim",   email: "david@acme.co", role: "Approver",  trips: 2 },
  { name: "Sara Cohen",  email: "sara@acme.co",  role: "Admin",     trips: 0 },
];

function Team() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-serif text-3xl text-primary">Team</h1>
        <Button>Invite member</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Trips (YTD)</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {TEAM.map((t) => (
            <TableRow key={t.email}>
              <TableCell>{t.name}</TableCell>
              <TableCell className="text-muted-foreground">{t.email}</TableCell>
              <TableCell>{t.role}</TableCell>
              <TableCell>{t.trips}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}