import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { CrmsService } from '../services/crms';
import { BuildingName, FacilityRoom } from '../models/crms.models';

export type FloorplanLayer = 'status' | 'occupancy' | 'temperature' | 'power';

@Component({
  selector: 'app-digital-twin-view',
  imports: [CommonModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
  },
  template: `
    <div class="space-y-5 font-sans">
      @if (!embedded()) {
        <!-- Standalone Page Header -->
        <div class="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-4 border-b border-[#DDE5E0] dark:border-[#29382F]">
          <div>
            <h1 class="text-2xl font-bold text-[#14201A] dark:text-[#EDF3EE]">
              Campus floorplan &amp; room status
            </h1>
            <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9] mt-1">
              Live room occupancy, climate, and availability for {{ crms.selectedBuilding() }}.
            </p>
          </div>

          <!-- Emergency Actions Control -->
          <div class="relative" data-emergency-menu>
            @if (!crms.emergency().active) {
              <div>
                <button
                  type="button"
                  (click)="emergencyMenuOpen.set(!emergencyMenuOpen())"
                  class="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 text-sm sm:text-xs font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors flex items-center gap-1.5"
                >
                  <mat-icon class="!w-4 !h-4 !text-[16px] text-amber-700 dark:text-amber-400">crisis_alert</mat-icon>
                  <span>Emergency actions</span>
                  <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">expand_more</mat-icon>
                </button>

                @if (emergencyMenuOpen()) {
                  <div
                    class="absolute right-0 mt-1.5 w-60 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] shadow-lg z-30 py-1 divide-y divide-[#DDE5E0] dark:divide-[#29382F]"
                  >
                    <button
                      type="button"
                      (click)="openEmergencyModal('drill')"
                      class="w-full text-left px-3.5 py-2.5 text-sm sm:text-xs text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] flex items-center gap-2"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px] text-amber-600 dark:text-amber-400">warning_amber</mat-icon>
                      <span>Start earthquake drill</span>
                    </button>
                    <button
                      type="button"
                      (click)="openEmergencyModal('lockdown')"
                      class="w-full text-left px-3.5 py-2.5 text-sm sm:text-xs text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] flex items-center gap-2"
                    >
                      <mat-icon class="!w-4 !h-4 !text-[16px] text-red-600 dark:text-red-400">lock</mat-icon>
                      <span>Trigger security lockdown</span>
                    </button>
                  </div>
                }
              </div>
            } @else {
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 dark:text-red-300">
                  <mat-icon class="!w-4 !h-4 !text-[16px]">warning</mat-icon>
                  <span>{{ crms.emergency().protocol }} active</span>
                </span>
                <button
                  type="button"
                  (click)="endEmergencyDrill()"
                  class="min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white transition-colors flex items-center gap-1.5"
                >
                  <mat-icon class="!w-4 !h-4 !text-[16px]">check_circle</mat-icon>
                  <span>End drill</span>
                </button>
              </div>
            }
          </div>
        </div>
      }

      <!-- Emergency Active Banner with Undo/End drill action -->
      @if (crms.emergency().active) {
        <div class="p-3 rounded-[8px] bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="flex items-start gap-2">
            <mat-icon class="!w-4 !h-4 !text-[16px] text-red-600 dark:text-red-400 shrink-0 mt-0.5">notification_important</mat-icon>
            <div>
              <p class="font-semibold text-red-900 dark:text-red-200">
                {{ crms.emergency().protocol }}
              </p>
              <p class="text-red-800/80 dark:text-red-300/80 mt-0.5">
                {{ crms.emergency().broadcastMessage }}
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="endEmergencyDrill()"
            class="min-h-[32px] px-3 py-1 rounded-[6px] border border-red-700 dark:border-red-500 bg-white dark:bg-[#181b19] text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950 font-semibold shrink-0"
          >
            End drill and restore locks
          </button>
        </div>
      }

      <!-- Floorplan Controls Bar: Building Switcher, Floor Switcher, Zoom, and List Toggle -->
      <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]">
        <!-- Building Tabs -->
        <div role="tablist" aria-label="Campus buildings" class="flex flex-wrap items-center gap-1.5">
          @for (bldg of buildings; track bldg) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="crms.selectedBuilding() === bldg"
              (click)="selectBuilding(bldg)"
              class="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md border transition-colors flex items-center gap-1.5 whitespace-nowrap"
              [class]="
                crms.selectedBuilding() === bldg
                  ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                  : 'bg-white dark:bg-[#19221D] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1C2E24]'
              "
            >
              <mat-icon class="!w-4 !h-4 !text-[16px]">domain</mat-icon>
              <span>{{ bldg }}</span>
            </button>
          }
        </div>

        <!-- Floor Filter, Zoom, and List Toggle -->
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <!-- Floor Switcher -->
          <div class="inline-flex items-center rounded-md border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] p-0.5">
            <button
              type="button"
              (click)="crms.selectedFloor.set('all')"
              class="px-2.5 py-1 rounded-[4px] text-xs transition-colors"
              [class]="
                crms.selectedFloor() === 'all'
                  ? 'bg-[#E8F3EC] text-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] font-semibold'
                  : 'text-[#4B5A52] dark:text-[#A3B3A9]'
              "
            >
              All floors
            </button>
            <button
              type="button"
              (click)="crms.selectedFloor.set(1)"
              class="px-2.5 py-1 rounded-[4px] font-mono text-xs transition-colors"
              [class]="
                crms.selectedFloor() === 1
                  ? 'bg-[#E8F3EC] text-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] font-semibold'
                  : 'text-[#4B5A52] dark:text-[#A3B3A9]'
              "
            >
              1F
            </button>
            <button
              type="button"
              (click)="crms.selectedFloor.set(2)"
              class="px-2.5 py-1 rounded-[4px] font-mono text-xs transition-colors"
              [class]="
                crms.selectedFloor() === 2
                  ? 'bg-[#E8F3EC] text-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] font-semibold'
                  : 'text-[#4B5A52] dark:text-[#A3B3A9]'
              "
            >
              2F
            </button>
          </div>

          <!-- Zoom Controls (when in map mode) -->
          @if (viewMode() === 'map') {
            <div class="inline-flex items-center rounded-md border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] p-0.5 font-mono">
              <button
                type="button"
                (click)="stepZoom(-20)"
                [disabled]="zoomPercent() <= 100"
                aria-label="Zoom out"
                class="px-2 py-1 text-xs disabled:opacity-40 hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] rounded-[4px]"
              >
                -
              </button>
              <span class="px-2 text-[11px] tabular-nums text-[#4B5A52] dark:text-[#A3B3A9]">
                {{ zoomPercent() }}%
              </span>
              <button
                type="button"
                (click)="stepZoom(20)"
                [disabled]="zoomPercent() >= 200"
                aria-label="Zoom in"
                class="px-2 py-1 text-xs disabled:opacity-40 hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] rounded-[4px]"
              >
                +
              </button>
              @if (zoomPercent() !== 100) {
                <button
                  type="button"
                  (click)="resetZoom()"
                  aria-label="Reset zoom to 100%"
                  class="ml-0.5 px-2 py-1 text-[11px] font-sans font-medium text-[#1B7F4B] dark:text-[#34D399] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] rounded-[4px] border-l border-[#DDE5E0] dark:border-[#29382F]"
                >
                  Reset
                </button>
              }
            </div>
          }

          <!-- View Mode Toggle (Map vs List) -->
          <button
            type="button"
            (click)="viewMode.set(viewMode() === 'map' ? 'list' : 'map')"
            class="min-h-[36px] px-3 py-1.5 rounded-md border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] font-medium flex items-center gap-1.5"
          >
            <mat-icon class="!w-4 !h-4 !text-[16px]">
              {{ viewMode() === 'map' ? 'view_list' : 'map' }}
            </mat-icon>
            <span>{{ viewMode() === 'map' ? 'List' : 'Floorplan' }}</span>
          </button>
        </div>
      </div>

      <!-- Main Layout: Floorplan/Table (Left 8 cols) + Selected Room Detail Panel (Right 4 cols on Desktop, Bottom Sheet on Mobile) -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-8 bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] rounded-[10px] p-4 sm:p-5 space-y-3.5">
          <!-- Room Tag Filter Strip -->
          @if (availableBuildingTags().length > 0) {
            <div class="flex flex-wrap items-center gap-1.5 pb-3 border-b border-[#DDE5E0] dark:border-[#29382F]" role="group" aria-label="Filter building rooms by tag">
              <span class="inline-flex items-center gap-1 text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] mr-1">
                <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">sell</mat-icon>
                <span>Highlight:</span>
              </span>
              <button
                type="button"
                [attr.aria-pressed]="selectedTag() === null"
                (click)="selectedTag.set(null)"
                class="min-h-[32px] px-2.5 py-1 rounded-md border text-xs transition-colors"
                [class]="
                  selectedTag() === null
                    ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                    : 'bg-[#F7F9F8] dark:bg-[#121815] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                "
              >
                All rooms
              </button>
              @for (tag of availableBuildingTags(); track tag) {
                <button
                  type="button"
                  [attr.aria-pressed]="selectedTag() === tag"
                  (click)="toggleTagFilter(tag)"
                  class="min-h-[32px] px-2.5 py-1 rounded-md border text-xs transition-colors"
                  [class]="
                    selectedTag() === tag
                      ? 'bg-[#E8F3EC] text-[#1B7F4B] border-[#1B7F4B] dark:bg-[#1C2E24] dark:text-[#34D399] dark:border-[#34D399] font-semibold'
                      : 'bg-[#F7F9F8] dark:bg-[#121815] text-[#4B5A52] dark:text-[#A3B3A9] border-[#DDE5E0] dark:border-[#29382F] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                  "
                >
                  {{ tag }}
                </button>
              }
            </div>
          }

          <!-- Layer Toggle and Legend Bar -->
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-2 border-b border-[#DDE5E0] dark:border-[#29382F] text-xs">
            <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span class="text-xs font-medium text-[#4B5A52] dark:text-[#A3B3A9] mr-1 shrink-0">Layer:</span>
              <div class="inline-flex rounded-md border border-[#DDE5E0] dark:border-[#29382F] bg-[#F7F9F8] dark:bg-[#121815] p-0.5">
                <button
                  type="button"
                  (click)="activeLayer.set('status')"
                  class="px-2.5 py-1 text-xs rounded-[4px] transition-colors"
                  [class]="
                    activeLayer() === 'status'
                      ? 'bg-[#1B7F4B] text-white font-semibold'
                      : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:bg-white dark:hover:bg-[#19221D]'
                  "
                >
                  Status
                </button>
                <button
                  type="button"
                  (click)="activeLayer.set('occupancy')"
                  class="px-2.5 py-1 text-xs rounded-[4px] transition-colors"
                  [class]="
                    activeLayer() === 'occupancy'
                      ? 'bg-[#1B7F4B] text-white font-semibold'
                      : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:bg-white dark:hover:bg-[#19221D]'
                  "
                >
                  Occupancy
                </button>
                <button
                  type="button"
                  (click)="activeLayer.set('temperature')"
                  class="px-2.5 py-1 text-xs rounded-[4px] transition-colors"
                  [class]="
                    activeLayer() === 'temperature'
                      ? 'bg-[#1B7F4B] text-white font-semibold'
                      : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:bg-white dark:hover:bg-[#19221D]'
                  "
                >
                  Temperature
                </button>
                <button
                  type="button"
                  (click)="activeLayer.set('power')"
                  class="px-2.5 py-1 text-xs rounded-[4px] transition-colors"
                  [class]="
                    activeLayer() === 'power'
                      ? 'bg-[#1B7F4B] text-white font-semibold'
                      : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:bg-white dark:hover:bg-[#19221D]'
                  "
                >
                  Power
                </button>
              </div>
            </div>

            <!-- Requirement 6: Legend - read-only row of swatches with labels (no checkboxes), collapsible on narrow screens -->
            <div class="flex items-center justify-between sm:justify-end gap-2">
              <button
                type="button"
                (click)="legendOpen.set(!legendOpen())"
                class="sm:hidden px-2.5 py-1 rounded-[4px] border border-[#DDE5E0] dark:border-[#29382F] text-[11px] font-medium text-[#4B5A52] dark:text-[#A3B3A9] inline-flex items-center gap-1"
              >
                <mat-icon class="!w-3.5 !h-3.5 !text-[14px]">info_outline</mat-icon>
                <span>{{ legendOpen() ? 'Hide legend' : 'Legend' }}</span>
              </button>
            </div>
          </div>

          <!-- Dynamic Read-only Swatches Legend per Active Layer -->
          <div
            class="flex-wrap items-center gap-3 sm:gap-4 text-[11px] text-[#4B5A52] dark:text-[#A3B3A9] pb-1.5 border-b border-[#DDE5E0] dark:border-[#29382F]"
            [class.hidden]="!legendOpen()"
            [class.flex]="legendOpen()"
            [class.sm:flex]="true"
          >
            @switch (activeLayer()) {
              @case ('status') {
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#94BFA4] bg-[#E8F3EC] dark:bg-[#14281D] inline-block"></span>
                  <span>Free</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#93B4D8] bg-[#EBF3FA] dark:bg-[#122336] inline-block"></span>
                  <span>In use</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#D97706] bg-[#FEF3E2] dark:bg-[#281F15] relative overflow-hidden inline-block">
                    <span class="absolute inset-0 bg-[repeating-linear-gradient(45deg,#d97706,#d97706_2px,transparent_2px,transparent_5px)] opacity-40"></span>
                  </span>
                  <span>Offline for maintenance</span>
                </span>
              }
              @case ('occupancy') {
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#94BFA4] bg-[#E8F3EC] dark:bg-[#14281D] inline-block"></span>
                  <span>Free (0%)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#7DD3FC] bg-[#E0F2FE] dark:bg-[#0C2B3D] inline-block"></span>
                  <span>Light (&lt;50%)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#35250D] inline-block"></span>
                  <span>Busy (50-84%)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#EA580C] bg-[#FED7AA] dark:bg-[#431C0A] inline-block"></span>
                  <span>Near capacity (&ge;85%)</span>
                </span>
              }
              @case ('temperature') {
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#7DD3FC] bg-[#E0F2FE] dark:bg-[#0C2B3D] inline-block"></span>
                  <span>Cool (&lt;22°C)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#94BFA4] bg-[#E8F3EC] dark:bg-[#14281D] inline-block"></span>
                  <span>Optimal (22-24.5°C)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#35250D] inline-block"></span>
                  <span>Warm (&gt;24.5°C)</span>
                </span>
              }
              @case ('power') {
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#94BFA4] bg-[#E8F3EC] dark:bg-[#14281D] inline-block"></span>
                  <span>Low (&lt;2 kW)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#7DD3FC] bg-[#E0F2FE] dark:bg-[#0C2B3D] inline-block"></span>
                  <span>Moderate (2-5 kW)</span>
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="w-3.5 h-3.5 rounded-[3px] border border-[#F59E0B] bg-[#FEF3C7] dark:bg-[#35250D] inline-block"></span>
                  <span>High (&gt;5 kW)</span>
                </span>
              }
            }
            <span class="flex items-center gap-1.5">
              <span class="w-3.5 h-3.5 rounded-[3px] border border-dashed border-[#1B7F4B] dark:border-[#34D399] bg-transparent inline-block"></span>
              <span>Safe zone</span>
            </span>
            <span class="flex items-center gap-1.5 ml-auto">
              <span class="w-3.5 h-3.5 rounded-[3px] border-2 border-[#14201A] dark:border-[#EDF3EE] bg-white dark:bg-[#19221D] inline-block"></span>
              <span>Selected</span>
            </span>
          </div>

          @if (buildingRooms().length === 0) {
            <div class="p-8 text-center space-y-2 border border-dashed border-[#DDE5E0] dark:border-[#29382F] rounded-md">
              <p class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                No rooms on Floor {{ crms.selectedFloor() }} in {{ crms.selectedBuilding() }}
              </p>
              <button
                type="button"
                (click)="crms.selectedFloor.set('all')"
                class="mt-1 min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md bg-[#1B7F4B] hover:bg-[#16683D] text-white inline-flex items-center gap-1.5"
              >
                <span>Show all floors</span>
              </button>
            </div>
          } @else if (viewMode() === 'map') {
            <!-- Requirement 2, 3, 10: Real Architectural Floorplan with Pinch-zoom & Wall lines/corridor -->
            <div
              (touchstart)="onTouchStart($event)"
              (touchmove)="onTouchMove($event)"
              (touchend)="onTouchEnd($event)"
              class="w-full overflow-x-auto bg-[#F7F8F6] dark:bg-[#111412] border border-[#dcdcd5] dark:border-[#2c322e] rounded-[8px] p-2 sm:p-3 touch-pan-x touch-pan-y"
            >
              <div [style.width.%]="zoomPercent()" class="min-w-[560px] sm:min-w-[620px] transition-all duration-150 mx-auto">
                <svg
                  viewBox="0 0 800 400"
                  preserveAspectRatio="xMidYMid meet"
                  class="w-full h-auto select-none"
                  role="group"
                  aria-label="Architectural floorplan of campus building"
                >
                  <defs>
                    <!-- Diagonal Hatch Pattern for Offline Rooms -->
                    <pattern
                      id="offlineHatch"
                      width="8"
                      height="8"
                      patternTransform="rotate(45)"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect width="8" height="8" [attr.fill]="crms.darkMode() ? '#281F15' : '#FEF3E2'" />
                      <line
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="8"
                        [attr.stroke]="crms.darkMode() ? '#b45309' : '#d97706'"
                        stroke-width="1.8"
                        stroke-opacity="0.5"
                      />
                    </pattern>

                    <!-- Selection Drop Shadow / Highlight Glow -->
                    <filter id="selectGlow" x="-10%" y="-10%" width="120%" height="120%">
                      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#000000" flood-opacity="0.18" />
                    </filter>
                  </defs>

                  <!-- Architectural Outer Building Footprint Boundary -->
                  <rect
                    x="16"
                    y="16"
                    width="768"
                    height="368"
                    rx="6"
                    fill="none"
                    [attr.stroke]="crms.darkMode() ? '#37413B' : '#B5C4BC'"
                    stroke-width="2"
                  />

                  <!-- Architectural Corridor Footprint -->
                  <rect
                    x="16"
                    y="175"
                    width="768"
                    height="40"
                    [attr.fill]="crms.darkMode() ? '#141816' : '#EFF1EE'"
                  />

                  <!-- Thin Corridor Wall Lines with Door Gaps -->
                  <line
                    x1="16"
                    y1="175"
                    x2="784"
                    y2="175"
                    [attr.stroke]="crms.darkMode() ? '#37413B' : '#B5C4BC'"
                    stroke-width="1.5"
                  />
                  <line
                    x1="16"
                    y1="215"
                    x2="784"
                    y2="215"
                    [attr.stroke]="crms.darkMode() ? '#37413B' : '#B5C4BC'"
                    stroke-width="1.5"
                  />

                  <!-- Central Corridor Label -->
                  <text
                    x="400"
                    y="199"
                    text-anchor="middle"
                    class="font-sans text-[11px] font-medium fill-[#76807A] dark:fill-[#8A958E] tracking-wider"
                  >
                    Central Corridor
                  </text>

                  <!-- Door Gaps and Swing Arc Markings for Each Room on the Corridor -->
                  @for (room of buildingRooms(); track 'door-' + room.id) {
                    @if (room.svgY + room.svgH <= 180) {
                      <!-- Top Room Door Gap into Corridor (Bottom of room) -->
                      <g>
                        <!-- Door Wall Opening Gap (White/Background Mask Line) -->
                        <line
                          [attr.x1]="room.svgX + 24"
                          y1="175"
                          [attr.x2]="room.svgX + 52"
                          y2="175"
                          [attr.stroke]="crms.darkMode() ? '#141816' : '#EFF1EE'"
                          stroke-width="3"
                        />
                        <!-- Door Leaf (Open swing) -->
                        <line
                          [attr.x1]="room.svgX + 24"
                          y1="175"
                          [attr.x2]="room.svgX + 24"
                          y2="149"
                          [attr.stroke]="crms.darkMode() ? '#88928c' : '#656d68'"
                          stroke-width="1.5"
                        />
                        <!-- Door Swing Arc -->
                        <path
                          [attr.d]="'M ' + (room.svgX + 24) + ' 149 A 26 26 0 0 1 ' + (room.svgX + 50) + ' 175'"
                          fill="none"
                          [attr.stroke]="crms.darkMode() ? '#4B554F' : '#B5C4BC'"
                          stroke-width="1"
                          stroke-dasharray="2 2"
                        />
                      </g>
                    } @else if (room.svgY >= 210) {
                      <!-- Bottom Room Door Gap into Corridor (Top of room) -->
                      <g>
                        <!-- Door Wall Opening Gap -->
                        <line
                          [attr.x1]="room.svgX + 24"
                          y1="215"
                          [attr.x2]="room.svgX + 52"
                          y2="215"
                          [attr.stroke]="crms.darkMode() ? '#141816' : '#EFF1EE'"
                          stroke-width="3"
                        />
                        <!-- Door Leaf (Open swing) -->
                        <line
                          [attr.x1]="room.svgX + 24"
                          y1="215"
                          [attr.x2]="room.svgX + 24"
                          y2="241"
                          [attr.stroke]="crms.darkMode() ? '#88928c' : '#656d68'"
                          stroke-width="1.5"
                        />
                        <!-- Door Swing Arc -->
                        <path
                          [attr.d]="'M ' + (room.svgX + 24) + ' 241 A 26 26 0 0 0 ' + (room.svgX + 50) + ' 215'"
                          fill="none"
                          [attr.stroke]="crms.darkMode() ? '#4B554F' : '#B5C4BC'"
                          stroke-width="1"
                          stroke-dasharray="2 2"
                        />
                      </g>
                    }
                  }

                  <!-- Rooms Elements -->
                  @for (room of buildingRooms(); track room.id) {
                    @let isSelected = selectedRoom().id === room.id;

                    <g
                      tabindex="0"
                      role="button"
                      [attr.aria-label]="room.code + ', ' + getPlainStatus(room) + ', occupancy ' + room.occupancyCount + ' of ' + room.capacity"
                      [attr.opacity]="roomMatchesTagFilter(room) ? '1' : '0.28'"
                      (click)="selectRoom(room.id)"
                      (keydown.enter)="selectRoom(room.id)"
                      (keydown.space)="$event.preventDefault(); selectRoom(room.id)"
                      class="cursor-pointer focus:outline-none transition-opacity duration-150"
                    >
                      <!-- Room Polygon -->
                      <rect
                        [attr.x]="room.svgX"
                        [attr.y]="room.svgY"
                        [attr.width]="room.svgW"
                        [attr.height]="room.svgH"
                        rx="4"
                        [attr.fill]="getRoomFill(room)"
                        [attr.stroke]="getRoomStroke(room, isSelected)"
                        [attr.stroke-width]="isSelected ? '2.5' : '1.5'"
                        [attr.stroke-dasharray]="!isSelected && room.isSafeZone ? '5 3' : 'none'"
                        [attr.filter]="isSelected ? 'url(#selectGlow)' : 'none'"
                      />

                      <!-- Requirement 3: Selection Light Highlight (subtle inset border) -->
                      @if (isSelected) {
                        <rect
                          [attr.x]="room.svgX + 2"
                          [attr.y]="room.svgY + 2"
                          [attr.width]="room.svgW - 4"
                          [attr.height]="room.svgH - 4"
                          rx="3"
                          fill="none"
                          stroke="rgba(255,255,255,0.85)"
                          stroke-width="1.5"
                        />
                      }

                      <!-- Room Code (top left) & Floor Badge (top right) -->
                      <text
                        [attr.x]="room.svgX + 14"
                        [attr.y]="room.svgY + 26"
                        class="font-mono font-bold text-[12px] fill-[#14201A] dark:fill-[#EDF3EE]"
                      >
                        {{ getShortRoomCode(room.code) }}
                      </text>
                      <text
                        [attr.x]="room.svgX + room.svgW - 14"
                        [attr.y]="room.svgY + 26"
                        text-anchor="end"
                        class="font-mono text-[10px] font-semibold fill-[#4B5A52] dark:fill-[#A3B3A9]"
                      >
                        {{ room.floor }}F
                      </text>

                      <!-- Room Name (clean Public Sans, truncated cleanly inside narrow rooms) -->
                      <text
                        [attr.x]="room.svgX + 14"
                        [attr.y]="room.svgY + 46"
                        class="font-sans text-[11px] font-medium fill-[#3D4741] dark:fill-[#B0BBB3]"
                      >
                        {{ getTrimmedRoomName(room.name, room.svgW) }}
                      </text>

                      <!-- Subtle Interior Architectural Divider Line -->
                      <line
                        [attr.x1]="room.svgX + 14"
                        [attr.y1]="room.svgY + 58"
                        [attr.x2]="room.svgX + room.svgW - 14"
                        [attr.y2]="room.svgY + 58"
                        [attr.stroke]="crms.darkMode() ? '#29382F' : '#DDE5E0'"
                        stroke-width="1"
                      />

                      <!-- Status & Telemetry Row: Status dot + Plain label on left, Layer metric on right -->
                      <circle
                        [attr.cx]="room.svgX + 19"
                        [attr.cy]="room.svgY + 76"
                        r="4"
                        [attr.fill]="getStatusDotColor(room)"
                      />
                      <text
                        [attr.x]="room.svgX + 29"
                        [attr.y]="room.svgY + 80"
                        class="font-sans text-[11px] font-semibold fill-[#14201A] dark:fill-[#EDF3EE]"
                      >
                        {{ getShortStatus(room) }}
                      </text>

                      <text
                        [attr.x]="room.svgX + room.svgW - 14"
                        [attr.y]="room.svgY + 80"
                        text-anchor="end"
                        class="font-mono text-[11px] font-medium fill-[#4B5A52] dark:fill-[#A3B3A9]"
                      >
                        {{ getRoomSecondaryMetric(room) }}
                      </text>

                      <!-- Fourth Row: Safe Zone or Assigned Course or Availability Note -->
                      <text
                        [attr.x]="room.svgX + 14"
                        [attr.y]="room.svgY + 102"
                        [class]="
                          room.isSafeZone
                            ? 'font-sans text-[10px] font-semibold fill-[#1B7F4B] dark:fill-[#34D399]'
                            : room.availabilityState !== 'Operational'
                              ? 'font-sans text-[10px] font-medium fill-amber-800 dark:fill-amber-300'
                              : 'font-mono text-[10px] fill-[#4B5A52] dark:fill-[#A3B3A9]'
                        "
                      >
                        {{ getRoomBottomNote(room) }}
                      </text>
                    </g>
                  }
                </svg>
              </div>
            </div>
          } @else {
            <!-- Accessible Room List View -->
            @if (filteredBuildingRooms().length === 0) {
              <div class="p-8 text-center space-y-2 border border-dashed border-[#DDE5E0] dark:border-[#29382F] rounded-lg">
                <p class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE]">
                  No rooms tagged "{{ selectedTag() }}" in {{ crms.selectedBuilding() }}
                </p>
                <button
                  type="button"
                  (click)="selectedTag.set(null)"
                  class="mt-1 min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE]"
                >
                  Show all rooms
                </button>
              </div>
            } @else {
              <div class="overflow-x-auto border border-[#DDE5E0] dark:border-[#29382F] rounded-lg">
                <table class="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr class="border-b border-[#DDE5E0] dark:border-[#29382F] bg-[#F7F9F8] dark:bg-[#121815] text-xs text-[#4B5A52] dark:text-[#A3B3A9]">
                      <th class="py-3 px-4 font-semibold">Room &amp; floor</th>
                      <th class="py-3 px-4 font-semibold">Status</th>
                      <th class="py-3 px-4 font-semibold text-right">Occupancy</th>
                      <th class="py-3 px-4 font-semibold text-right">Climate &amp; power</th>
                      <th class="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#DDE5E0] dark:divide-[#29382F]">
                    @for (rm of filteredBuildingRooms(); track rm.id) {
                      <tr
                        tabindex="0"
                        class="hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] cursor-pointer transition-colors"
                        [class.bg-[#E8F3EC]]="selectedRoom().id === rm.id && !crms.darkMode()"
                        [class.dark:bg-[#1C2E24]]="selectedRoom().id === rm.id && crms.darkMode()"
                        (click)="selectRoom(rm.id)"
                        (keydown.enter)="selectRoom(rm.id)"
                        (keydown.space)="$event.preventDefault(); selectRoom(rm.id)"
                      >
                        <td class="py-3.5 px-4">
                          <div class="font-mono text-xs font-bold text-[#1B7F4B] dark:text-[#34D399]">
                            {{ rm.code }} · Floor {{ rm.floor }}
                          </div>
                          <div class="font-medium text-[#14201A] dark:text-[#EDF3EE] mt-0.5">{{ rm.name }}</div>
                          @if (rm.tags.length > 0) {
                            <div class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] mt-0.5">
                              {{ rm.tags.join(' · ') }}
                            </div>
                          }
                        </td>
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <span class="inline-flex items-center gap-1.5 text-sm font-medium text-[#14201A] dark:text-[#EDF3EE]">
                            <mat-icon
                              class="!w-4 !h-4 !text-[18px]"
                              [class]="
                                rm.availabilityState !== 'Operational'
                                  ? 'text-[#B45309]'
                                  : rm.occupancyCount === 0
                                    ? 'text-[#1B7F4B]'
                                    : 'text-[#2563EB]'
                              "
                            >
                              {{ rm.availabilityState !== 'Operational' ? 'build_circle' : rm.occupancyCount === 0 ? 'check_circle' : 'groups' }}
                            </mat-icon>
                            <span>{{ getPlainStatus(rm) }}</span>
                          </span>
                        </td>
                        <td class="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#14201A] dark:text-[#EDF3EE]">
                          {{ rm.occupancyCount }} of {{ rm.capacity }}
                        </td>
                        <td class="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#4B5A52] dark:text-[#A3B3A9]">
                          {{ rm.hvacTempC }}°C · {{ rm.energyKw }} kW
                        </td>
                        <td class="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            (click)="$event.stopPropagation(); selectRoom(rm.id)"
                            class="min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }

          <!-- Requirement 9: Bottom Summary in Sans Font with Plain Wording and Correct Plurals -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#DDE5E0] dark:border-[#29382F] text-xs font-sans">
            <div>
              <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Rooms</span>
              <p class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                {{ buildingRooms().length }} {{ buildingRooms().length === 1 ? 'room' : 'rooms' }}
              </p>
            </div>
            <div class="sm:border-l sm:border-[#DDE5E0] dark:sm:border-[#29382F] sm:pl-4">
              <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Occupants</span>
              <p class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                {{ buildingOccupancy() }} {{ buildingOccupancy() === 1 ? 'person inside' : 'people inside' }}
              </p>
            </div>
            <div class="sm:border-l sm:border-[#DDE5E0] dark:sm:border-[#29382F] sm:pl-4">
              <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Power load</span>
              <p class="text-sm font-semibold font-mono text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                {{ buildingEnergyKw() }} kW
              </p>
            </div>
            <div class="sm:border-l sm:border-[#DDE5E0] dark:sm:border-[#29382F] sm:pl-4">
              <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Maintenance</span>
              <p class="text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5">
                @if (buildingUnavailableCount() === 0) {
                  No rooms offline
                } @else {
                  {{ buildingUnavailableCount() }} {{ buildingUnavailableCount() === 1 ? 'room offline' : 'rooms offline' }}
                }
              </p>
            </div>
          </div>
        </div>

        <!-- Mobile Backdrop when Bottom Sheet Inspector is open (<lg) -->
        @if (mobileInspectorOpen()) {
          <button
            type="button"
            aria-label="Close room details"
            (click)="mobileInspectorOpen.set(false)"
            class="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden w-full h-full cursor-default"
          ></button>
        }

        <!-- Requirement 8: Detail Panel for the Selected Room, in STRICT ORDER -->
        <aside
          aria-label="Selected room inspector"
          class="bg-white dark:bg-[#19221D] border border-[#DDE5E0] dark:border-[#29382F] p-5 space-y-4 lg:col-span-4 lg:static lg:block lg:rounded-[10px] lg:max-h-none lg:z-auto"
          [class.fixed]="mobileInspectorOpen()"
          [class.inset-x-0]="mobileInspectorOpen()"
          [class.bottom-0]="mobileInspectorOpen()"
          [class.z-50]="mobileInspectorOpen()"
          [class.rounded-t-2xl]="mobileInspectorOpen()"
          [class.max-h-[85dvh]]="mobileInspectorOpen()"
          [class.overflow-y-auto]="mobileInspectorOpen()"
          [class.shadow-2xl]="mobileInspectorOpen()"
          [class.hidden]="!mobileInspectorOpen()"
        >
          @if (selectedRoom(); as room) {
            <div class="w-10 h-1.5 rounded-full bg-[#CBD5D0] dark:bg-[#3A4D42] mx-auto lg:hidden" aria-hidden="true"></div>

            <!-- 1. Room Name and Code -->
            <div class="pb-3.5 border-b border-[#DDE5E0] dark:border-[#29382F]">
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-xs font-semibold text-[#1B7F4B] dark:text-[#34D399]">
                  {{ room.code }} · Floor {{ room.floor }}
                </span>
                <button
                  type="button"
                  (click)="mobileInspectorOpen.set(false)"
                  aria-label="Close room details"
                  class="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg border border-[#DDE5E0] dark:border-[#29382F] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24]"
                >
                  <mat-icon class="!w-5 !h-5 !text-[20px]">close</mat-icon>
                </button>
              </div>
              <h3 class="text-lg font-bold text-[#14201A] dark:text-[#EDF3EE] mt-1 font-display">
                {{ room.name }}
              </h3>

              <!-- 2. Status (Icon + Neutral Text) -->
              <div class="flex flex-wrap items-center gap-3 mt-2">
                <span class="inline-flex items-center gap-1.5 text-sm font-medium text-[#14201A] dark:text-[#EDF3EE]">
                  <mat-icon
                    class="!w-4 !h-4 !text-[18px]"
                    [class]="
                      room.availabilityState !== 'Operational'
                        ? 'text-[#B45309]'
                        : room.occupancyCount === 0
                          ? 'text-[#1B7F4B]'
                          : 'text-[#2563EB]'
                    "
                  >
                    {{ room.availabilityState !== 'Operational' ? 'build_circle' : room.occupancyCount === 0 ? 'check_circle' : 'groups' }}
                  </mat-icon>
                  <span>{{ getPlainStatus(room) }}</span>
                </span>
                @if (room.isSafeZone) {
                  <span class="inline-flex items-center gap-1 text-xs text-[#1B7F4B] dark:text-[#34D399] font-medium">
                    <mat-icon class="!w-4 !h-4 !text-[16px]">verified_user</mat-icon>
                    <span>Safe zone</span>
                  </span>
                }
              </div>

              @if (room.tags.length > 0) {
                <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2.5 text-xs">
                  @for (tag of room.tags; track tag; let last = $last) {
                    <button
                      type="button"
                      (click)="toggleTagFilter(tag)"
                      class="transition-colors hover:underline"
                      [class]="
                        selectedTag() === tag
                          ? 'text-[#1B7F4B] dark:text-[#34D399] font-semibold underline'
                          : 'text-[#4B5A52] dark:text-[#A3B3A9] hover:text-[#14201A] dark:hover:text-[#EDF3EE]'
                      "
                    >
                      {{ tag }}
                    </button>
                    @if (!last) {
                      <span class="text-[#DDE5E0] dark:text-[#29382F]" aria-hidden="true">·</span>
                    }
                  }
                </div>
              }

              <!-- 3. Short alert if offline -->
              @if (room.availabilityState !== 'Operational') {
                <div class="mt-3 p-3 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-700/30 text-xs text-amber-950 dark:text-amber-200 space-y-1">
                  <div class="flex items-center gap-1.5 font-semibold">
                    <mat-icon class="!w-4 !h-4 !text-[16px] text-amber-700 dark:text-amber-400">build</mat-icon>
                    <span>Work order <span class="font-mono">{{ offlineWorkOrder()?.ticketNo }}</span> in progress</span>
                  </div>
                  <p class="text-amber-900/90 dark:text-amber-200/90">
                    Expected resolution: {{ offlineWorkOrder()?.expectedDate }}
                  </p>
                  @if (room.unavailabilityReason) {
                    <p class="text-amber-800 dark:text-amber-300">
                      {{ room.unavailabilityReason }}
                    </p>
                  }
                </div>
              }
            </div>

            <!-- 4. Live readings -->
            <div class="space-y-2.5">
              <span class="text-xs font-semibold text-[#4B5A52] dark:text-[#A3B3A9]">Live readings</span>
              <div class="grid grid-cols-2 gap-2.5 text-xs">
                <div class="p-3 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F]">
                  <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Occupancy</span>
                  <p class="font-mono text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5 tabular-nums">
                    {{ room.occupancyCount }} of {{ room.capacity }}
                  </p>
                </div>

                <div class="p-3 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F]">
                  <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Temperature</span>
                  <p class="font-mono text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5 tabular-nums">
                    {{ room.hvacTempC }}°C
                  </p>
                </div>

                <div class="p-3 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F]">
                  <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Power</span>
                  <p class="font-mono text-sm font-semibold text-[#14201A] dark:text-[#EDF3EE] mt-0.5 tabular-nums">
                    {{ room.energyKw }} kW
                  </p>
                </div>

                <div class="p-3 rounded-lg bg-[#F7F9F8] dark:bg-[#121815] border border-[#DDE5E0] dark:border-[#29382F]">
                  <span class="text-[#4B5A52] dark:text-[#A3B3A9]">Door state</span>
                  <p class="text-sm font-medium text-[#14201A] dark:text-[#EDF3EE] mt-0.5 flex items-center gap-1 font-sans">
                    <mat-icon class="!w-4 !h-4 !text-[16px]">
                      {{ room.smartLockState === 'Locked' ? 'lock' : 'lock_open' }}
                    </mat-icon>
                    <span>{{ room.smartLockState }}</span>
                  </p>
                </div>
              </div>
            </div>

            <!-- 5. Schedule for today -->
            <div class="space-y-2.5 pt-3 border-t border-[#DDE5E0] dark:border-[#29382F] text-sm">
              <span class="text-xs font-semibold text-[#4B5A52] dark:text-[#A3B3A9]">Schedule for today</span>
              @if (roomTermCourses().length === 0) {
                <p class="text-sm text-[#4B5A52] dark:text-[#A3B3A9]">
                  No scheduled classes or reservations today.
                </p>
              } @else {
                <div class="divide-y divide-[#DDE5E0] dark:divide-[#29382F] border border-[#DDE5E0] dark:border-[#29382F] rounded-lg bg-[#F7F9F8] dark:bg-[#121815]">
                  @for (course of roomTermCourses(); track course.id) {
                    <div class="p-3 space-y-1">
                      <div class="flex items-center justify-between gap-2 font-mono text-xs">
                        <span class="font-bold text-[#14201A] dark:text-[#EDF3EE]">{{ course.courseCode }}</span>
                        <span class="text-[#4B5A52] dark:text-[#A3B3A9]">
                          {{ formatSchedule(course.scheduleDays, course.startTime, course.endTime) }}
                        </span>
                      </div>
                      <p class="text-xs text-[#4B5A52] dark:text-[#A3B3A9] font-sans truncate">
                        {{ course.courseTitle }} · {{ course.instructorName }}
                      </p>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- 6. Primary Action + More Actions -->
            <div class="pt-3.5 border-t border-[#DDE5E0] dark:border-[#29382F] space-y-2.5">
              @if (room.availabilityState === 'Operational') {
                <button
                  type="button"
                  (click)="bookSelectedRoom(room); mobileInspectorOpen.set(false)"
                  class="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1B7F4B] hover:bg-[#16683D] text-white transition-colors flex items-center justify-center gap-1.5"
                >
                  <mat-icon class="!w-4 !h-4 !text-[18px]">event_available</mat-icon>
                  <span>Reserve this room</span>
                </button>
              } @else {
                <button
                  type="button"
                  (click)="findAlternateRoom(room); mobileInspectorOpen.set(false)"
                  class="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] text-[#14201A] dark:text-[#EDF3EE] transition-colors flex items-center justify-center gap-1.5"
                >
                  <mat-icon class="!w-4 !h-4 !text-[18px]">swap_horiz</mat-icon>
                  <span>Find alternate room</span>
                </button>
              }

              <div class="relative" data-more-actions>
                <button
                  type="button"
                  (click)="moreActionsOpen.set(!moreActionsOpen())"
                  class="w-full min-h-[42px] px-3.5 py-2 text-sm sm:text-xs font-medium rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] text-[#14201A] dark:text-[#EDF3EE] hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>More actions</span>
                  <mat-icon class="!w-4 !h-4 !text-[16px]">expand_more</mat-icon>
                </button>

                @if (moreActionsOpen()) {
                  <div
                    class="absolute left-0 right-0 bottom-full mb-1.5 rounded-lg border border-[#DDE5E0] dark:border-[#29382F] bg-white dark:bg-[#19221D] shadow-lg z-30 py-1 divide-y divide-[#DDE5E0] dark:divide-[#29382F]"
                  >
                    <div class="px-2 py-1.5">
                      <button
                        type="button"
                        [disabled]="crms.activeRole() === 'Student'"
                        (click)="crms.toggleRoomSmartLock(room.id); moreActionsOpen.set(false)"
                        class="w-full text-left px-2.5 py-2 text-xs rounded-md hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] disabled:opacity-40 flex items-center justify-between"
                      >
                        <span class="flex items-center gap-2">
                          <mat-icon class="!w-4 !h-4 !text-[16px]">
                            {{ room.smartLockState === 'Locked' ? 'lock_open' : 'lock' }}
                          </mat-icon>
                          <span>{{ room.smartLockState === 'Locked' ? 'Unlock door' : 'Lock door' }}</span>
                        </span>
                        @if (crms.activeRole() === 'Student') {
                          <span class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Staff only</span>
                        }
                      </button>
                    </div>

                    <div class="px-2 py-1.5">
                      @if (room.availabilityState === 'Operational') {
                        <button
                          type="button"
                          [disabled]="crms.activeRole() === 'Student'"
                          (click)="confirmMaintenanceOutage(room); moreActionsOpen.set(false)"
                          class="w-full text-left px-2.5 py-2 text-xs rounded-md hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] disabled:opacity-40 flex items-center justify-between"
                        >
                          <span class="flex items-center gap-2">
                            <mat-icon class="!w-4 !h-4 !text-[16px]">build</mat-icon>
                            <span>Place room offline</span>
                          </span>
                          @if (crms.activeRole() === 'Student') {
                            <span class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Admin only</span>
                          }
                        </button>
                      } @else {
                        <button
                          type="button"
                          [disabled]="crms.activeRole() === 'Student'"
                          (click)="crms.toggleRoomAvailability(room.id, 'Operational'); moreActionsOpen.set(false)"
                          class="w-full text-left px-2.5 py-2 text-xs rounded-md hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] disabled:opacity-40 flex items-center justify-between"
                        >
                          <span class="flex items-center gap-2">
                            <mat-icon class="!w-4 !h-4 !text-[16px]">check_circle</mat-icon>
                            <span>Restore room</span>
                          </span>
                          @if (crms.activeRole() === 'Student') {
                            <span class="text-[11px] text-[#4B5A52] dark:text-[#A3B3A9]">Admin only</span>
                          }
                        </button>
                      }
                    </div>

                    <div class="px-2 py-1.5">
                      <button
                        type="button"
                        (click)="crms.setModule('rooms-courses'); moreActionsOpen.set(false); mobileInspectorOpen.set(false)"
                        class="w-full text-left px-2.5 py-2 text-xs rounded-md hover:bg-[#F7F9F8] dark:hover:bg-[#1F2A24] flex items-center justify-between"
                      >
                        <span class="flex items-center gap-2">
                          <mat-icon class="!w-4 !h-4 !text-[16px]">calendar_today</mat-icon>
                          <span>Full schedule</span>
                        </span>
                        <mat-icon class="!w-4 !h-4 !text-[16px] text-[#4B5A52] dark:text-[#A3B3A9]">chevron_right</mat-icon>
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </aside>
      </div>

      <!-- Requirement 7: Typed Confirmation Dialog for Emergency Actions -->
      @if (emergencyModalType(); as modalType) {
        <div class="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div class="bg-white dark:bg-[#181b19] border border-[#dcdcd5] dark:border-[#2c322e] rounded-[12px] p-5 max-w-md w-full shadow-2xl space-y-4">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2">
                <mat-icon class="!w-5 !h-5 !text-[20px]" [class]="modalType === 'drill' ? 'text-amber-600' : 'text-red-600'">
                  {{ modalType === 'drill' ? 'warning_amber' : 'lock' }}
                </mat-icon>
                <h3 class="text-base font-bold text-[#161917] dark:text-[#eceee9]">
                  {{ modalType === 'drill' ? 'Start earthquake drill' : 'Trigger security lockdown' }}
                </h3>
              </div>
              <button
                type="button"
                (click)="closeEmergencyModal()"
                class="p-1 rounded-[4px] hover:bg-[#efefeb] dark:hover:bg-[#202422] text-[#88928c]"
              >
                <mat-icon class="!w-4 !h-4 !text-[16px]">close</mat-icon>
              </button>
            </div>

            <!-- What will happen -->
            <div class="space-y-1 text-xs">
              <span class="font-semibold text-[#161917] dark:text-[#eceee9]">What will happen:</span>
              <p class="text-[#4a504c] dark:text-[#b5bdb8]">
                @if (modalType === 'drill') {
                  Broadcasts a magnitude 6.8 seismic alert across campus, initiates drop-cover-and-hold guidance, and automatically unlocks all emergency exit doors to designated muster safe zones.
                } @else {
                  Initiates immediate perimeter security lockdown across campus, locks all RFID exterior and corridor doors, and instructs all occupants to shelter in place.
                }
              </p>
            </div>

            <!-- Who gets notified -->
            <div class="space-y-1 text-xs">
              <span class="font-semibold text-[#161917] dark:text-[#eceee9]">Who gets notified:</span>
              <p class="text-[#4a504c] dark:text-[#b5bdb8]">
                Campus Security Dispatch, Physical Plant Operations, Faculty floor marshals, and all mobile app users on Biñan Campus.
              </p>
            </div>

            <!-- Confirmation Requirement: Type action name or Hold button -->
            <div class="space-y-2 pt-2 border-t border-[#dcdcd5] dark:border-[#2c322e]">
              <label for="typedConfirmInput" class="block text-xs font-medium text-[#161917] dark:text-[#eceee9]">
                To confirm, type <span class="font-mono font-bold">{{ modalType === 'drill' ? 'DRILL' : 'LOCKDOWN' }}</span> below:
              </label>
              <input
                id="typedConfirmInput"
                type="text"
                [value]="typedConfirmation()"
                (input)="onTypedConfirmInput($event)"
                [placeholder]="modalType === 'drill' ? 'DRILL' : 'LOCKDOWN'"
                class="w-full min-h-[40px] px-3 py-2 text-sm font-mono uppercase rounded-[6px] border border-[#dcdcd5] dark:border-[#2c322e] bg-[#fbfbfa] dark:bg-[#121413] text-[#161917] dark:text-[#eceee9] focus:outline-none focus:ring-1 focus:ring-[#14532d]"
              />
            </div>

            <!-- Modal Action Buttons -->
            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="closeEmergencyModal()"
                class="min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-[6px] border border-[#dcdcd5] dark:border-[#2c322e] hover:bg-[#efefeb] dark:hover:bg-[#202422]"
              >
                Cancel
              </button>
              <button
                type="button"
                [disabled]="!isEmergencyConfirmed(modalType)"
                (click)="executeEmergencyAction(modalType)"
                class="min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-[6px] text-white transition-colors disabled:opacity-40"
                [class]="modalType === 'drill' ? 'bg-amber-700 hover:bg-amber-800' : 'bg-red-700 hover:bg-red-800'"
              >
                Confirm action
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class DigitalTwinView {
  readonly crms = inject(CrmsService);
  readonly embedded = input<boolean>(false);

  // Requirement 10: On screens under 768px, map first with pinch-zoom, bottom sheet for details, and a "List" toggle
  readonly viewMode = signal<'map' | 'list'>('map');
  readonly zoomPercent = signal<number>(100);
  readonly legendOpen = signal<boolean>(false);
  readonly mobileInspectorOpen = signal<boolean>(false);
  readonly emergencyMenuOpen = signal<boolean>(false);
  readonly moreActionsOpen = signal<boolean>(false);
  readonly selectedTag = signal<string | null>(null);

  // Layer toggle above the map: Status, Occupancy, Temperature, Power
  readonly activeLayer = signal<FloorplanLayer>('status');

  // Emergency action modal state
  readonly emergencyModalType = signal<'drill' | 'lockdown' | null>(null);
  readonly typedConfirmation = signal<string>('');

  // Touch tracking for pinch-zoom
  private touchStartDist = 0;
  private initialZoom = 100;

  readonly buildings: BuildingName[] = [
    'Main Academic Hall',
    'Science & Innovation Wing',
    'University Sports Complex',
    'Student Union Center',
  ];

  constructor() {
    effect(() => {
      const presetTag = this.crms.floorplanTagFilter();
      if (presetTag !== null) {
        this.selectedTag.set(presetTag);
        this.crms.floorplanTagFilter.set(null);
      }
    });
  }

  readonly buildingRooms = computed(() => {
    const floor = this.crms.selectedFloor();
    return this.crms
      .rooms()
      .filter(
        (r) =>
          r.building === this.crms.selectedBuilding() &&
          (floor === 'all' || r.floor === floor)
      );
  });

  readonly availableBuildingTags = computed(() => {
    const priorityOrder = ['Lab', 'Quiet', 'Collaborative'];
    const tagSet = new Set<string>();
    for (const room of this.buildingRooms()) {
      for (const tag of room.tags) {
        tagSet.add(tag);
      }
    }
    const prioritized = priorityOrder.filter((t) => tagSet.has(t));
    const remaining = Array.from(tagSet)
      .filter((t) => !priorityOrder.includes(t))
      .sort((a, b) => a.localeCompare(b));
    return [...prioritized, ...remaining];
  });

  readonly filteredBuildingRooms = computed(() => {
    const activeTag = this.selectedTag();
    if (!activeTag) return this.buildingRooms();
    return this.buildingRooms().filter((r) => r.tags.includes(activeTag));
  });

  roomMatchesTagFilter(room: FacilityRoom): boolean {
    const activeTag = this.selectedTag();
    return !activeTag || room.tags.includes(activeTag);
  }

  toggleTagFilter(tag: string): void {
    this.selectedTag.update((curr) => (curr === tag ? null : tag));
  }

  readonly selectedRoom = computed(() => {
    const current = this.crms.getRoomById(this.crms.selectedRoomId());
    if (current && current.building === this.crms.selectedBuilding()) {
      return current;
    }
    return this.buildingRooms()[0] || this.crms.rooms()[0];
  });

  readonly roomTermCourses = computed(() => {
    const room = this.selectedRoom();
    if (!room) return [];
    return this.crms.termCourses().filter((c) => c.constantRoomId === room.id);
  });

  readonly offlineWorkOrder = computed(() => {
    const room = this.selectedRoom();
    if (!room || room.availabilityState === 'Operational') return null;
    const wo =
      this.crms.workOrders().find((w) => w.targetRoomId === room.id && w.status !== 'Resolved' && w.blocksRoomAvailability) ||
      this.crms.workOrders().find((w) => w.targetRoomId === room.id && w.status !== 'Resolved');
    if (wo) {
      return {
        ticketNo: wo.ticketNo,
        expectedDate: this.crms.formatTimestamp12Hour(wo.slaDeadline),
      };
    }
    return {
      ticketNo: 'Scheduled ticket',
      expectedDate: 'Pending maintenance estimate',
    };
  });

  readonly buildingOccupancy = computed(() =>
    this.buildingRooms().reduce((acc, r) => acc + r.occupancyCount, 0)
  );

  readonly buildingEnergyKw = computed(() =>
    Number(this.buildingRooms().reduce((acc, r) => acc + r.energyKw, 0).toFixed(1))
  );

  readonly buildingUnavailableCount = computed(
    () => this.buildingRooms().filter((r) => r.availabilityState !== 'Operational').length
  );

  onEscape(): void {
    this.emergencyMenuOpen.set(false);
    this.moreActionsOpen.set(false);
    if (this.emergencyModalType()) {
      this.closeEmergencyModal();
    }
  }

  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;
    if (this.emergencyMenuOpen() && !target.closest('[data-emergency-menu]')) {
      this.emergencyMenuOpen.set(false);
    }
    if (this.moreActionsOpen() && !target.closest('[data-more-actions]')) {
      this.moreActionsOpen.set(false);
    }
  }

  selectBuilding(bldg: BuildingName): void {
    this.crms.selectedBuilding.set(bldg);
    this.crms.selectedFloor.set('all');
    const firstRoom = this.crms.rooms().find((r) => r.building === bldg);
    if (firstRoom) {
      this.crms.selectedRoomId.set(firstRoom.id);
    }
  }

  selectRoom(roomId: string): void {
    this.crms.selectedRoomId.set(roomId);
    this.moreActionsOpen.set(false);
    this.mobileInspectorOpen.set(true);
  }

  stepZoom(delta: number): void {
    this.zoomPercent.update((z) => Math.max(100, Math.min(200, z + delta)));
  }

  resetZoom(): void {
    this.zoomPercent.set(100);
  }

  // Requirement 2: Helper to get short room code ("Rm 101") so no text overflows
  getShortRoomCode(fullCode: string): string {
    if (!fullCode) return '';
    return fullCode.split(',')[0].trim();
  }

  // Requirement 5: Plain labels: "Free", "In use", "Offline for maintenance"
  getPlainStatus(room: FacilityRoom): string {
    if (room.availabilityState !== 'Operational') {
      return 'Offline for maintenance';
    }
    if (room.occupancyCount === 0) {
      return 'Free';
    }
    return 'In use';
  }

  getShortStatus(room: FacilityRoom): string {
    if (room.availabilityState !== 'Operational') {
      return room.svgW <= 250 ? 'Offline' : 'Offline for maintenance';
    }
    if (room.occupancyCount === 0) {
      return 'Free';
    }
    return 'In use';
  }

  getStatusBadgeClasses(room: FacilityRoom): string {
    if (room.availabilityState !== 'Operational') {
      return 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-800';
    }
    if (room.occupancyCount === 0) {
      return 'bg-[#E8F3EC] dark:bg-[#14281D] text-[#1B7F4B] dark:text-[#34D399] border border-[#94BFA4] dark:border-[#234A33]';
    }
    return 'bg-[#EBF3FA] dark:bg-[#122336] text-[#2563EB] dark:text-[#60A5FA] border border-[#93B4D8] dark:border-[#203B5A]';
  }

  getStatusDotColor(room: FacilityRoom): string {
    if (room.availabilityState !== 'Operational') {
      return '#D97706';
    }
    if (room.occupancyCount === 0) {
      return '#1B7F4B';
    }
    return '#2563EB';
  }

  // Requirement 2, 4: Room SVG fill based on active layer
  getRoomFill(room: FacilityRoom): string {
    const isDark = this.crms.darkMode();

    // Offline rooms always display the diagonal hatch pattern
    if (room.availabilityState !== 'Operational') {
      return 'url(#offlineHatch)';
    }

    const layer = this.activeLayer();
    if (layer === 'status') {
      // Free (soft green), In use (soft blue)
      if (room.occupancyCount === 0) {
        return isDark ? '#14281D' : '#E8F3EC';
      }
      return isDark ? '#122336' : '#EBF3FA';
    }

    if (layer === 'occupancy') {
      const pct = (room.occupancyCount / room.capacity) * 100;
      if (pct === 0) return isDark ? '#14281D' : '#E8F3EC';
      if (pct < 50) return isDark ? '#0C2B3D' : '#E0F2FE';
      if (pct < 85) return isDark ? '#35250D' : '#FEF3C7';
      return isDark ? '#431C0A' : '#FED7AA';
    }

    if (layer === 'temperature') {
      if (room.hvacTempC < 22.0) return isDark ? '#0C2B3D' : '#E0F2FE';
      if (room.hvacTempC <= 24.5) return isDark ? '#14281D' : '#E8F3EC';
      return isDark ? '#35250D' : '#FEF3C7';
    }

    if (layer === 'power') {
      if (room.energyKw < 2.0) return isDark ? '#14281D' : '#E8F3EC';
      if (room.energyKw <= 5.0) return isDark ? '#0C2B3D' : '#E0F2FE';
      return isDark ? '#35250D' : '#FEF3C7';
    }

    return isDark ? '#181b19' : '#fbfbfa';
  }

  // Requirement 3: Selected room with 2px dark outline; never same color as status
  getRoomStroke(room: FacilityRoom, isSelected: boolean): string {
    const isDark = this.crms.darkMode();
    if (isSelected) {
      return isDark ? '#EDF3EE' : '#14201A';
    }
    if (room.availabilityState !== 'Operational') {
      return isDark ? '#B45309' : '#D97706';
    }
    if (room.isSafeZone) {
      return isDark ? '#34D399' : '#1B7F4B';
    }
    if (room.occupancyCount === 0) {
      return isDark ? '#234A33' : '#94BFA4';
    }
    return isDark ? '#203B5A' : '#93B4D8';
  }

  // Value shown inside the room under the room code
  getRoomLayerMetric(room: FacilityRoom): string {
    const layer = this.activeLayer();
    if (layer === 'temperature') {
      return `${room.hvacTempC}°C`;
    }
    if (layer === 'power') {
      return `${room.energyKw} kW`;
    }
    return `${room.occupancyCount}/${room.capacity}`;
  }

  getOccupancyPercent(room: FacilityRoom): number {
    if (!room.capacity) return 0;
    return Math.round((room.occupancyCount / room.capacity) * 100);
  }

  getTrimmedRoomName(name: string, maxWidth: number): string {
    // Budget 7.8px per character with 40px horizontal margin so narrow rooms never overflow
    const maxChars = Math.max(10, Math.floor((maxWidth - 40) / 7.8));
    if (name.length <= maxChars) return name;
    return name.slice(0, Math.max(9, maxChars - 1)) + '…';
  }

  getRoomBottomNote(room: FacilityRoom): string {
    const maxChars = Math.max(16, Math.floor((room.svgW - 32) / 6.3));
    let note: string;
    if (room.isSafeZone) {
      note = `Safe zone · ${room.safeZoneCapacity || room.capacity} max`;
    } else if (room.availabilityState !== 'Operational') {
      note = room.svgW <= 250 ? 'Maintenance · Relocate' : 'Under maintenance · Relocate class';
    } else {
      const courses = this.getCoursesForRoomText(room.id);
      note = courses !== 'Open' ? `Course: ${courses}` : 'Open for reservations';
    }
    if (note.length <= maxChars) return note;
    return note.slice(0, Math.max(14, maxChars - 1)) + '…';
  }

  getRoomSecondaryMetric(room: FacilityRoom): string {
    const layer = this.activeLayer();
    if (layer === 'occupancy') {
      return `${room.occupancyCount}/${room.capacity} (${this.getOccupancyPercent(room)}%)`;
    }
    if (layer === 'temperature') {
      return `${room.hvacTempC}°C`;
    }
    if (layer === 'power') {
      return `${room.energyKw} kW`;
    }
    return room.svgW <= 250
      ? `${room.occupancyCount}/${room.capacity}`
      : `${room.occupancyCount}/${room.capacity} seats`;
  }

  getCoursesForRoomText(roomId: string): string {
    const courses = this.crms
      .termCourses()
      .filter((c) => c.constantRoomId === roomId)
      .map((c) => c.courseCode);
    return courses.length > 0 ? courses.join(', ') : 'Open';
  }

  // Requirement 5: Format schedule into friendly 12-hour format ("MWF, 9:00-10:30 AM")
  formatTime12h(timeStr: string): string {
    if (!timeStr) return '';
    const [hStr, mStr] = timeStr.split(':');
    const h = parseInt(hStr, 10);
    if (isNaN(h)) return timeStr;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${mStr || '00'} ${ampm}`;
  }

  formatSchedule(days: string, start: string, end: string): string {
    const startFmt = this.formatTime12h(start);
    const endFmt = this.formatTime12h(end);
    const startParts = startFmt.split(' ');
    const endParts = endFmt.split(' ');
    if (startParts[1] && endParts[1] && startParts[1] === endParts[1]) {
      return `${days}, ${startParts[0]}-${endFmt}`;
    }
    return `${days}, ${startFmt}-${endFmt}`;
  }

  // Requirement 7: Emergency Actions
  openEmergencyModal(type: 'drill' | 'lockdown'): void {
    this.emergencyMenuOpen.set(false);
    this.typedConfirmation.set('');
    this.emergencyModalType.set(type);
  }

  closeEmergencyModal(): void {
    this.emergencyModalType.set(null);
    this.typedConfirmation.set('');
  }

  onTypedConfirmInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.typedConfirmation.set(input.value);
  }

  isEmergencyConfirmed(type: 'drill' | 'lockdown'): boolean {
    const expected = type === 'drill' ? 'DRILL' : 'LOCKDOWN';
    return this.typedConfirmation().trim().toUpperCase() === expected;
  }

  executeEmergencyAction(type: 'drill' | 'lockdown'): void {
    const protocol = type === 'drill'
      ? 'Earthquake Drill / Seismic Alert'
      : 'Facility Security Lockdown';
    const msg = type === 'drill'
      ? 'Drop, cover, and hold. Proceed to designated muster safe zones. All emergency exit RFID doors are unlocked.'
      : 'Facility security lockdown initiated. All perimeter RFID doors are locked; remain inside current room.';
    this.crms.triggerEmergencyProtocol(protocol, msg);
    this.closeEmergencyModal();
  }

  endEmergencyDrill(): void {
    this.crms.resolveEmergency();
    this.crms.pushToast(
      'Drill ended',
      'All campus locks and facilities restored to normal status.',
      'info',
      {
        label: 'Undo',
        onUndo: () => {
          this.crms.triggerEmergencyProtocol(
            'Earthquake Drill / Seismic Alert',
            'Seismic alert drill resumed.'
          );
        },
      }
    );
  }

  // Requirement 8: Actions in Detail Panel
  bookSelectedRoom(room: FacilityRoom): void {
    this.crms.openQuickBookForRoom(room.id);
  }

  findAlternateRoom(room: FacilityRoom): void {
    const assignedCourse = this.crms
      .termCourses()
      .find((c) => c.constantRoomId === room.id);
    if (assignedCourse) {
      this.crms.relocationCourseId.set(assignedCourse.id);
    }
    this.crms.activeModule.set('rooms-courses');
  }

  confirmMaintenanceOutage(room: FacilityRoom): void {
    const affectedCount = this.crms
      .termCourses()
      .filter((c) => c.constantRoomId === room.id).length;
    this.crms.requestConfirmation({
      title: `Place ${room.code} under maintenance?`,
      consequence:
        affectedCount > 0
          ? `This marks ${room.name} unavailable and unlocks alternate-room reservations for ${affectedCount} assigned term course(s).`
          : `This blocks new reservations in ${room.name} until restored to operational status.`,
      confirmLabel: 'Place under maintenance',
      severity: 'warning',
      onConfirm: () => {
        this.crms.toggleRoomAvailability(
          room.id,
          'Under Maintenance',
          'Scheduled HVAC & smartboard calibration'
        );
      },
    });
  }

  // Requirement 10: Touch handlers for pinch-to-zoom
  onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 2) {
      const xDiff = event.touches[0].clientX - event.touches[1].clientX;
      const yDiff = event.touches[0].clientY - event.touches[1].clientY;
      this.touchStartDist = Math.hypot(xDiff, yDiff);
      this.initialZoom = this.zoomPercent();
    }
  }

  onTouchMove(event: TouchEvent): void {
    if (event.touches.length === 2 && this.touchStartDist > 0) {
      const xDiff = event.touches[0].clientX - event.touches[1].clientX;
      const yDiff = event.touches[0].clientY - event.touches[1].clientY;
      const dist = Math.hypot(xDiff, yDiff);
      const scale = dist / this.touchStartDist;
      const newZoom = Math.max(100, Math.min(200, Math.round(this.initialZoom * scale)));
      this.zoomPercent.set(newZoom);
    }
  }

  onTouchEnd(event: TouchEvent): void {
    if (event.touches.length < 2) {
      this.touchStartDist = 0;
    }
  }
}
