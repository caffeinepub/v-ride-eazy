import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, DollarSign, TrendingUp, CreditCard, Wallet, Phone, Edit } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useGetPaymentSummary, useGetAllPaymentTransactions, useGetCustomerCareNumber, useGetAllUserBalances, useAdminSetUserBalance, useListAllUsers } from '../hooks/useQueries';
import { PaymentMethod, PaymentStatus } from '../backend';
import type { Principal } from '@icp-sdk/core/principal';
import { truncatePrincipal, formatDateTime, formatINR } from '../utils/adminFormat';

export default function PaymentOptionsPage() {
  const navigate = useNavigate();
  const { data: paymentSummary, isLoading: summaryLoading } = useGetPaymentSummary();
  const { data: transactions, isLoading: transactionsLoading } = useGetAllPaymentTransactions();
  const { data: customerCareNumber } = useGetCustomerCareNumber();
  const { data: allBalances, isLoading: balancesLoading } = useGetAllUserBalances();
  const { data: allUsers } = useListAllUsers();
  const setBalance = useAdminSetUserBalance();
  
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [editBalanceUser, setEditBalanceUser] = useState<{ principal: Principal; cryptoBalance: number; vcoinsBalance: number } | null>(null);
  const [cryptoInput, setCryptoInput] = useState('');
  const [vcoinsInput, setVcoinsInput] = useState('');

  const filteredTransactions = paymentFilter === 'all' 
    ? transactions || []
    : (transactions || []).filter(t => t.paymentMethod === paymentFilter);

  const getUserName = (principal: Principal): string => {
    const user = allUsers?.find(u => u.principal.toString() === principal.toString());
    return user?.name || 'Unknown User';
  };

  const handleEditBalance = (principal: Principal, cryptoBalance: number, vcoinsBalance: number) => {
    setEditBalanceUser({ principal, cryptoBalance, vcoinsBalance });
    setCryptoInput(cryptoBalance.toString());
    setVcoinsInput(vcoinsBalance.toString());
  };

  const handleSaveBalance = async () => {
    if (!editBalanceUser) return;

    try {
      await setBalance.mutateAsync({
        user: editBalanceUser.principal,
        cryptoBalance: parseFloat(cryptoInput) || 0,
        vcoinsBalance: parseFloat(vcoinsInput) || 0,
      });
      toast.success('User balance updated successfully');
      setEditBalanceUser(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update balance');
    }
  };

  const getPaymentMethodBadge = (method: PaymentMethod) => {
    const methodMap: Record<PaymentMethod, { variant: 'default' | 'secondary' | 'outline', label: string }> = {
      [PaymentMethod.upi]: { variant: 'default', label: 'UPI' },
      [PaymentMethod.crypto]: { variant: 'secondary', label: 'Crypto' },
      [PaymentMethod.vcoins]: { variant: 'outline', label: 'V-Coins' },
    };
    const config = methodMap[method];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getStatusBadge = (status: PaymentStatus) => {
    if (status === PaymentStatus.completed) {
      return <Badge variant="default">Completed</Badge>;
    } else if (status === PaymentStatus.failed) {
      return <Badge variant="destructive">Failed</Badge>;
    } else if (status === PaymentStatus.refunded) {
      return <Badge variant="outline">Refunded</Badge>;
    } else {
      return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div className="admin-theme min-h-screen bg-background">
      <div className="container mx-auto p-4 lg:p-8 space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate({ to: '/' })}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Payment Options</h1>
              <p className="text-muted-foreground">Transaction summaries and payment analytics</p>
            </div>
          </div>
          {customerCareNumber && (
            <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 shadow-sm">
              <Phone className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Support: {customerCareNumber}</span>
            </div>
          )}
        </div>

        {summaryLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
                  <DollarSign className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {formatINR(paymentSummary?.totalRevenue || 0)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {paymentSummary?.totalTransactions || 0} transactions
                  </p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">UPI Payments</CardTitle>
                  <CreditCard className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {paymentSummary?.upiTransactions.toString() || '0'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Total UPI transactions</p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Crypto Payments</CardTitle>
                  <TrendingUp className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {paymentSummary?.cryptoTransactions.toString() || '0'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Total crypto transactions</p>
                </CardContent>
              </Card>

              <Card className="border-border bg-card shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">V-Coins Payments</CardTitle>
                  <Wallet className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {paymentSummary?.vcoinsTransactions.toString() || '0'}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Total V-Coins transactions</p>
                </CardContent>
              </Card>
            </div>

            {/* Transactions Table */}
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <CardTitle className="text-xl font-semibold">All Transactions</CardTitle>
                  <Select value={paymentFilter} onValueChange={(value) => setPaymentFilter(value as any)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Filter by method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Methods</SelectItem>
                      <SelectItem value={PaymentMethod.upi}>UPI</SelectItem>
                      <SelectItem value={PaymentMethod.crypto}>Crypto</SelectItem>
                      <SelectItem value={PaymentMethod.vcoins}>V-Coins</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {transactionsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  </div>
                ) : !filteredTransactions || filteredTransactions.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No transactions found
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-border hover:bg-transparent">
                            <TableHead className="font-semibold">Transaction ID</TableHead>
                            <TableHead className="font-semibold">Trip ID</TableHead>
                            <TableHead className="font-semibold">User</TableHead>
                            <TableHead className="font-semibold">Method</TableHead>
                            <TableHead className="font-semibold text-right">Amount</TableHead>
                            <TableHead className="font-semibold">Status</TableHead>
                            <TableHead className="font-semibold">Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredTransactions.map((tx) => (
                            <TableRow key={tx.transactionId.toString()} className="border-border">
                              <TableCell className="font-mono text-sm font-medium">
                                #{tx.transactionId.toString()}
                              </TableCell>
                              <TableCell className="font-mono text-sm">#{tx.tripId.toString()}</TableCell>
                              <TableCell className="font-mono text-xs text-muted-foreground">
                                {truncatePrincipal(tx.user)}
                              </TableCell>
                              <TableCell>{getPaymentMethodBadge(tx.paymentMethod)}</TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatINR(tx.amount)}
                              </TableCell>
                              <TableCell>{getStatusBadge(tx.status)}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {formatDateTime(tx.timestamp)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* User Balances */}
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-xl font-semibold">User Balances</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {balancesLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  </div>
                ) : !allBalances || allBalances.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground">
                    No user balances found
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <ScrollArea className="h-[400px]">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-border hover:bg-transparent">
                            <TableHead className="font-semibold">User</TableHead>
                            <TableHead className="font-semibold">Name</TableHead>
                            <TableHead className="font-semibold text-right">Crypto Balance</TableHead>
                            <TableHead className="font-semibold text-right">V-Coins Balance</TableHead>
                            <TableHead className="font-semibold">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {allBalances.map(([principal, balance]) => (
                            <TableRow key={principal.toString()} className="border-border">
                              <TableCell className="font-mono text-xs text-muted-foreground">
                                {truncatePrincipal(principal)}
                              </TableCell>
                              <TableCell className="font-medium">{getUserName(principal)}</TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatINR(balance.cryptoBalance)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {balance.vcoinsBalance.toFixed(2)}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditBalance(principal, balance.cryptoBalance, balance.vcoinsBalance)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Edit Balance Dialog */}
        <Dialog open={!!editBalanceUser} onOpenChange={() => setEditBalanceUser(null)}>
          <DialogContent className="admin-theme bg-card border-border">
            <DialogHeader>
              <DialogTitle>Edit User Balance</DialogTitle>
              <DialogDescription>
                Update crypto and V-Coins balance for {editBalanceUser ? getUserName(editBalanceUser.principal) : ''}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="cryptoBalance">Crypto Balance (₹)</Label>
                <Input
                  id="cryptoBalance"
                  type="number"
                  step="0.01"
                  value={cryptoInput}
                  onChange={(e) => setCryptoInput(e.target.value)}
                  placeholder="Enter crypto balance"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vcoinsBalance">V-Coins Balance</Label>
                <Input
                  id="vcoinsBalance"
                  type="number"
                  step="0.01"
                  value={vcoinsInput}
                  onChange={(e) => setVcoinsInput(e.target.value)}
                  placeholder="Enter V-Coins balance"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditBalanceUser(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveBalance} disabled={setBalance.isPending}>
                {setBalance.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
