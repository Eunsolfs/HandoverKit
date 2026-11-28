import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { BoxesIcon } from "lucide-react";
import { useState } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@handoverkit/ui/components/select";
import { cn } from "@handoverkit/ui/lib/utils";

import { DataTable } from "#src/components/app/data-table.tsx";
import type { DataTableColumn } from "#src/components/app/data-table.tsx";
import { EmptyState } from "#src/components/app/empty-state.tsx";
import { ErrorState } from "#src/components/app/error-state.tsx";
import { FormField } from "#src/components/app/form-field.tsx";
import { ItemThumbnail } from "#src/components/app/item-thumbnail.tsx";
import { PageSkeleton } from "#src/components/app/loading.tsx";
import { PageHeader } from "#src/components/app/page-header.tsx";
import { StatusBadge } from "#src/components/app/status-badge.tsx";
import type { ItemDto } from "#src/features/admin/shared.ts";
import { useActiveTeam } from "#src/lib/active-team.tsx";
import { api } from "#src/lib/api.ts";

const INVENTORY_COLUMNS: DataTableColumn<ItemDto>[] = [
  {
    cell: (item) => (
      <div className="flex items-center gap-2.5">
        <ItemThumbnail imageUrl={item.imageUrl} itemName={item.name} />
        <div className="grid min-w-0 gap-0.5">
          <span className="font-medium break-words">{item.name}</span>
          <span className="text-muted-foreground text-xs">
            {item.spec ?? "无规格"}
          </span>
        </div>
      </div>
    ),
    header: "物品",
    key: "name",
  },
  {
    cell: (item) => item.unit,
    header: "单位",
    key: "unit",
  },
  {
    align: "right",
    cell: (item) => (
      <div className="flex items-center justify-end gap-2">
        {item.lowStock ? (
          <StatusBadge label="低库存" status="low-stock" tone="warning" />
        ) : null}
        <span
          className={cn(
            "tabular-nums",
            item.lowStock && "text-warning-foreground"
          )}
        >
          {item.stock}
        </span>
      </div>
    ),
    header: "库存",
    key: "stock",
  },
  {
    align: "right",
    cell: (item) => item.minStock,
    className: "tabular-nums",
    header: "最低库存",
    key: "minStock",
  },
  {
    cell: (item) => item.subWarehouseName,
    header: "子仓库",
    key: "subWarehouse",
  },
  {
    cell: (item) => item.location ?? "—",
    header: "存放位置",
    hideOnMobile: true,
    key: "location",
  },
];

const InventoryPage = () => {
  const { activeTeamId: teamId } = useActiveTeam();
  const [explicitMatterId, setExplicitMatterId] = useState<string | null>(null);

  const [explicitWarehouseId, setExplicitWarehouseId] = useState<string | null>(
    null
  );

  const mattersQuery = useQuery({
    ...api.matters.list.queryOptions({
      input: { teamId: teamId ?? undefined },
    }),
    enabled: teamId !== null,
  });

  const matters = mattersQuery.data ?? [];

  const selectedMatterId = matters.some(
    (matter) => matter.id === explicitMatterId
  )
    ? explicitMatterId
    : (matters[0]?.id ?? null);

  const warehousesQuery = useQuery({
    ...api.subWarehouses.list.queryOptions({
      input: { matterId: selectedMatterId ?? "" },
    }),
    enabled: selectedMatterId !== null,
  });

  const warehouses = warehousesQuery.data ?? [];

  const selectedWarehouseId = warehouses.some(
    (warehouse) => warehouse.id === explicitWarehouseId
  )
    ? explicitWarehouseId
    : (warehouses[0]?.id ?? null);

  const itemsQuery = useQuery({
    ...api.items.list.queryOptions({
      input: { subWarehouseId: selectedWarehouseId ?? "" },
    }),
    enabled: selectedWarehouseId !== null,
  });

  if (teamId === null) {
    return (
      <div className="grid gap-6">
        <PageHeader
          description="只读查看当前团队仓库里的现有物品与库存数量"
          title="物品库存"
        />
        <EmptyState
          description="当前账号还没有加入团队，请联系管理员。"
          icon={BoxesIcon}
          title="暂无团队"
        />
      </div>
    );
  }

  if (mattersQuery.isPending) {
    return <PageSkeleton />;
  }

  if (mattersQuery.isError) {
    return (
      <ErrorState
        error={mattersQuery.error}
        onRetry={() => {
          void mattersQuery.refetch();
        }}
      />
    );
  }

  return (
    <div className="grid gap-6">
      <PageHeader
        description="只读查看当前团队仓库里的现有物品与库存数量；如需入库或调整请联系管理员"
        title="物品库存"
      />

      <div className="flex flex-wrap items-end gap-3">
        <FormField
          className="w-full sm:w-auto"
          id="inventory-matter"
          label="交接事项"
        >
          {(field) => (
            <Select
              disabled={matters.length === 0}
              items={matters.map((matter) => ({
                label: matter.name,
                value: matter.id,
              }))}
              onValueChange={(next: string | null) => {
                if (next !== null) {
                  setExplicitMatterId(next);
                  setExplicitWarehouseId(null);
                }
              }}
              value={selectedMatterId}
            >
              <SelectTrigger className="w-full sm:w-56" id={field.id}>
                <SelectValue placeholder="选择交接事项" />
              </SelectTrigger>
              <SelectContent>
                {matters.map((matter) => (
                  <SelectItem key={matter.id} value={matter.id}>
                    {matter.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          className="w-full sm:w-auto"
          id="inventory-sub-warehouse"
          label="子仓库"
        >
          {(field) => (
            <Select
              disabled={warehouses.length === 0}
              items={warehouses.map((warehouse) => ({
                label: warehouse.name,
                value: warehouse.id,
              }))}
              onValueChange={(next: string | null) => {
                if (next !== null) {
                  setExplicitWarehouseId(next);
                }
              }}
              value={selectedWarehouseId}
            >
              <SelectTrigger className="w-full sm:w-48" id={field.id}>
                <SelectValue placeholder="选择子仓库" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((warehouse) => (
                  <SelectItem key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>
      </div>

      <DataTable
        columns={INVENTORY_COLUMNS}
        empty={
          <EmptyState
            description="该子仓库还没有物品，或物品已全部停用。"
            icon={BoxesIcon}
            title="暂无物品"
          />
        }
        error={itemsQuery.error ?? undefined}
        getRowKey={(item) => item.id}
        loading={itemsQuery.isPending}
        onRetry={() => {
          void itemsQuery.refetch();
        }}
        rows={itemsQuery.data ?? []}
      />
    </div>
  );
};

export const Route = createFileRoute("/_app/inventory")({
  component: InventoryPage,
});
