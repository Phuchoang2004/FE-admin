import { Activity, AlertTriangle, CheckCircle, RefreshCw, Trash2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../ui/dialog";
import { Textarea } from "../../ui/textarea";

const queues = [
  {
    name: "order_processing",
    messages: 234,
    consumers: 5,
    rate: 45,
    dlq: 3,
    status: "healthy",
  },
  {
    name: "email_notifications",
    messages: 1245,
    consumers: 3,
    rate: 120,
    dlq: 12,
    status: "healthy",
  },
  {
    name: "image_processing",
    messages: 56,
    consumers: 2,
    rate: 8,
    dlq: 1,
    status: "healthy",
  },
  {
    name: "payment_verification",
    messages: 789,
    consumers: 1,
    rate: 15,
    dlq: 45,
    status: "warning",
  },
];

const failedMessages = [
  {
    id: "MSG-001",
    queue: "payment_verification",
    payload: '{"orderId": "ORD-12345", "amount": 299.99}',
    error: "Connection timeout",
    timestamp: "2024-11-22 15:30:00",
    retries: 3,
  },
  {
    id: "MSG-002",
    queue: "email_notifications",
    payload: '{"userId": "USR-456", "template": "order_confirmation"}',
    error: "Invalid email format",
    timestamp: "2024-11-22 15:28:00",
    retries: 1,
  },
  {
    id: "MSG-003",
    queue: "order_processing",
    payload: '{"orderId": "ORD-67890", "items": [...]}',
    error: "Database connection lost",
    timestamp: "2024-11-22 15:25:00",
    retries: 5,
  },
];

export function QueuePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2>Message Queue Monitoring</h2>
        <p className="text-muted-foreground">RabbitMQ dashboard and failed message management</p>
      </div>

      {/* Queue Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <Activity className="size-5 text-primary" />
              <div>
                <div className="text-2xl">2,324</div>
                <p className="text-xs text-muted-foreground">Total Messages</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <CheckCircle className="size-5 text-green-600" />
              <div>
                <div className="text-2xl">11</div>
                <p className="text-xs text-muted-foreground">Active Consumers</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <RefreshCw className="size-5 text-blue-600" />
              <div>
                <div className="text-2xl">188/s</div>
                <p className="text-xs text-muted-foreground">Processing Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-red-600" />
              <div>
                <div className="text-2xl">61</div>
                <p className="text-xs text-muted-foreground">Dead Letter Queue</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Queue Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Queue Overview</CardTitle>
          <CardDescription>Real-time queue metrics and consumer status</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Queue Name</TableHead>
                <TableHead>Messages</TableHead>
                <TableHead>Consumers</TableHead>
                <TableHead>Rate (msg/s)</TableHead>
                <TableHead>DLQ</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {queues.map((queue) => (
                <TableRow key={queue.name}>
                  <TableCell className="font-mono">{queue.name}</TableCell>
                  <TableCell>{queue.messages.toLocaleString()}</TableCell>
                  <TableCell>{queue.consumers}</TableCell>
                  <TableCell>{queue.rate}</TableCell>
                  <TableCell>
                    <Badge variant={queue.dlq > 10 ? "destructive" : "secondary"}>
                      {queue.dlq}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={queue.status === "healthy" ? "default" : "destructive"}
                      className={
                        queue.status === "healthy"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                          : ""
                      }
                    >
                      {queue.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      View Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Failed Messages */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Dead Letter Queue</CardTitle>
              <CardDescription>Failed messages requiring attention</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              <RefreshCw className="size-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Message ID</TableHead>
                <TableHead>Queue</TableHead>
                <TableHead>Error</TableHead>
                <TableHead>Timestamp</TableHead>
                <TableHead>Retries</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {failedMessages.map((message) => (
                <TableRow key={message.id}>
                  <TableCell className="font-mono">{message.id}</TableCell>
                  <TableCell>{message.queue}</TableCell>
                  <TableCell className="max-w-xs truncate text-destructive">
                    {message.error}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {message.timestamp}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{message.retries}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <RefreshCw className="size-4 mr-2" />
                            Reprocess
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Reprocess Message</DialogTitle>
                            <DialogDescription>
                              Review and reprocess this failed message
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm">Message ID</label>
                              <p className="font-mono text-sm text-muted-foreground">
                                {message.id}
                              </p>
                            </div>
                            <div>
                              <label className="text-sm">Error</label>
                              <p className="text-sm text-destructive">{message.error}</p>
                            </div>
                            <div>
                              <label className="text-sm">Payload</label>
                              <Textarea
                                value={message.payload}
                                className="font-mono text-xs"
                                rows={4}
                                readOnly
                              />
                            </div>
                          </div>
                          <DialogFooter>
                            <Button variant="outline">Cancel</Button>
                            <Button>
                              <RefreshCw className="size-4 mr-2" />
                              Reprocess Message
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                      <Button variant="ghost" size="sm">
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* System Health */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Consumer Health</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p>order_processing</p>
                <p className="text-sm text-muted-foreground">5 consumers active</p>
              </div>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                Healthy
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>email_notifications</p>
                <p className="text-sm text-muted-foreground">3 consumers active</p>
              </div>
              <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                Healthy
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>payment_verification</p>
                <p className="text-sm text-muted-foreground">1 consumer active</p>
              </div>
              <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300">
                Degraded
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Connection Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p>RabbitMQ Server</p>
                <p className="text-sm text-muted-foreground">rabbitmq.prod.local:5672</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>Management Plugin</p>
                <p className="text-sm text-muted-foreground">Port 15672</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p>Erlang VM</p>
                <p className="text-sm text-muted-foreground">Version 24.3</p>
              </div>
              <CheckCircle className="size-5 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
