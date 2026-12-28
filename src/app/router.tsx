import type { ComponentType } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { BackendRequired } from '@/components/feedback/BackendRequired'
import { AppLayout } from '@/components/layout/AppLayout'
import { CenteredLayout } from '@/components/layout/CenteredLayout'
import { DashboardPage } from './pages/DashboardPage'
import { MorePage } from './pages/MorePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RouteErrorPage } from './pages/RouteErrorPage'
import type { PermissionKey } from '@/features/permissions/catalog'
import { RequireAuth, RequireCompany, RequirePermission } from './route-guards'

// Obrazovky modulov sa sťahujú až pri prvom otvorení, aby úvodný bundle ostal malý.
const lazyPage = (load: () => Promise<ComponentType>, permission?: PermissionKey) => async () => {
  const Page = await load()
  return {
    element: (
      <BackendRequired>
        <RequirePermission permission={permission}>
          <Page />
        </RequirePermission>
      </BackendRequired>
    ),
  }
}

// Aj veľké stránky mimo modulov (Nastavenia, výber firmy) sa sťahujú až pri otvorení.
const settings = lazyPage(() => import('@/features/settings/SettingsPage').then((m) => m.SettingsPage))
const companySelect = lazyPage(() => import('@/features/companies/CompanySelectPage').then((m) => m.CompanySelectPage))
const catalogAdmin = lazyPage(() => import('@/features/equipment/CatalogAdminPage').then((m) => m.CatalogAdminPage))
const companyCreate = lazyPage(() => import('@/features/companies/CompanyCreatePage').then((m) => m.CompanyCreatePage))
const equipmentList = lazyPage(() => import('@/features/equipment/EquipmentListPage').then((m) => m.EquipmentListPage), 'equipment.view')
const equipmentDetail = lazyPage(() => import('@/features/equipment/EquipmentDetailPage').then((m) => m.EquipmentDetailPage), 'equipment.view')
const printQueue = lazyPage(() => import('@/features/print/PrintQueuePage').then((m) => m.PrintQueuePage))
const printBatch = lazyPage(() => import('@/features/print/PrintBatchPage').then((m) => m.PrintBatchPage))
const notes = lazyPage(() => import('@/features/notes/NotesPage').then((m) => m.NotesPage))
const soldPrint = lazyPage(() => import('@/features/equipment/SoldPrintPage').then((m) => m.SoldPrintPage), 'equipment.edit')
const ampPresets = lazyPage(() => import('@/features/equipment/AmpPresetsPrintPage').then((m) => m.AmpPresetsPrintPage), 'equipment.view')
const availability = lazyPage(() => import('@/features/equipment/AvailabilityPage').then((m) => m.AvailabilityPage), 'equipment.view')
const inventoryPoster = lazyPage(() => import('@/features/equipment/InventoryPosterPage').then((m) => m.InventoryPosterPage), 'equipment.view')
const equipmentGroup = lazyPage(() => import('@/features/equipment/EquipmentGroupPage').then((m) => m.EquipmentGroupPage), 'equipment.view')
const equipmentForm = lazyPage(() => import('@/features/equipment/EquipmentFormPage').then((m) => m.EquipmentFormPage), 'equipment.view')
const equipmentExcel = lazyPage(() => import('@/features/equipment/EquipmentExcelPage').then((m) => m.EquipmentExcelPage), 'equipment.view')
const addressPrint = lazyPage(() => import('@/features/networks/AddressPrintPage').then((m) => m.AddressPrintPage), 'networks.view')
const wifiQrPrint = lazyPage(() => import('@/features/networks/WifiQrPrintPage').then((m) => m.WifiQrPrintPage), 'networks.view')
const networks = lazyPage(() => import('@/features/networks/NetworksPage').then((m) => m.NetworksPage), 'networks.view')
const eventFaults = lazyPage(() => import('@/features/requests/EventFaults').then((m) => m.EventFaultsPage), 'equipment.view')
const firmware = lazyPage(() => import('@/features/firmware/FirmwarePage').then((m) => m.FirmwarePage), 'equipment.view')
const licenses = lazyPage(() => import('@/features/licenses/LicensesPage').then((m) => m.LicensesPage), 'equipment.view')
const capsules = lazyPage(() => import('@/features/capsules/CapsulesPage').then((m) => m.CapsulesPage), 'equipment.view')
const serviceRequests = lazyPage(() => import('@/features/requests/ServiceRequestsPage').then((m) => m.ServiceRequestsPage))
const serviceRequestForm = lazyPage(() => import('@/features/requests/ServiceRequestFormPage').then((m) => m.ServiceRequestFormPage))
const profit = lazyPage(() => import('@/features/profit/ProfitPage').then((m) => m.ProfitPage), 'payouts.manage')
const report = lazyPage(() => import('@/features/report/YearReportPage').then((m) => m.YearReportPage), 'report.view')
const dmx = lazyPage(() => import('@/features/dmx/DmxPage').then((m) => m.DmxPage))
const calculators = lazyPage(() => import('@/features/calculators/CalculatorsPage').then((m) => m.CalculatorsPage))
const led = lazyPage(() => import('@/features/led/LedCalculatorPage').then((m) => m.LedCalculatorPage))
const office = lazyPage(() => import('@/features/office/OfficePage').then((m) => m.OfficePage))
const incidents = lazyPage(() => import('@/features/incidents/IncidentsPage').then((m) => m.IncidentsPage))
const orderReview = lazyPage(() => import('@/features/orders/ReviewPage').then((m) => m.ReviewPage), 'equipment.edit')
const orderStats = lazyPage(() => import('@/features/orders/OrderStatsPage').then((m) => m.OrderStatsPage), 'orders.view')
const cableSet = lazyPage(() => import('@/features/equipment/CableSetPage').then((m) => m.CableSetPage), 'equipment.view')
const casesList = lazyPage(() => import('@/features/cases/CasesListPage').then((m) => m.CasesListPage), 'cases.view')
const racksList = lazyPage(() => import('@/features/racks/RacksPage').then((m) => m.RacksPage), 'racks.view')
const rackForm = lazyPage(() => import('@/features/racks/RackFormPage').then((m) => m.RackFormPage), 'racks.edit')
const rackDetail = lazyPage(() => import('@/features/racks/RackDetailPage').then((m) => m.RackDetailPage), 'racks.view')
const stagePlotEditor = lazyPage(() => import('@/features/stageplot/StagePlotEditorPage').then((m) => m.StagePlotEditorPage), 'events.edit')
const synopticEditor = lazyPage(() => import('@/features/synoptic/SynopticEditorPage').then((m) => m.SynopticEditorPage), 'events.edit')
const rfPlanEditor = lazyPage(() => import('@/features/rfplan/RfPlanEditorPage').then((m) => m.RfPlanEditorPage), 'events.edit')
const sitePlanEditor = lazyPage(() => import('@/features/siteplan/SitePlanEditorPage').then((m) => m.SitePlanEditorPage), 'events.edit')
const rackEditor = lazyPage(() => import('@/features/racks/RackEditorPage').then((m) => m.RackEditorPage), 'racks.edit')
const caseDetail = lazyPage(() => import('@/features/cases/CaseDetailPage').then((m) => m.CaseDetailPage), 'cases.view')
const caseForm = lazyPage(() => import('@/features/cases/CaseFormPage').then((m) => m.CaseFormPage), 'cases.view')
const caseLabel = lazyPage(() => import('@/features/cases/CaseLabelPage').then((m) => m.CaseLabelPage), 'cases.view')
const caseContent = lazyPage(() => import('@/features/cases/CaseContentSheetPage').then((m) => m.CaseContentSheetPage), 'cases.view')
const vehiclesList = lazyPage(() => import('@/features/vehicles/VehiclesListPage').then((m) => m.VehiclesListPage), 'vehicles.view')
const vehicleDetail = lazyPage(() => import('@/features/vehicles/VehicleDetailPage').then((m) => m.VehicleDetailPage), 'vehicles.view')
const vehicleForm = lazyPage(() => import('@/features/vehicles/VehicleFormPage').then((m) => m.VehicleFormPage), 'vehicles.view')
const loansList = lazyPage(() => import('@/features/loans/LoansListPage').then((m) => m.LoansListPage), 'loans.view')
const loanDetail = lazyPage(() => import('@/features/loans/LoanDetailPage').then((m) => m.LoanDetailPage), 'loans.view')
const loanSheet = lazyPage(() => import('@/features/loans/LoanSheetPage').then((m) => m.LoanSheetPage), 'loans.view')
const loanForm = lazyPage(() => import('@/features/loans/LoanFormPage').then((m) => m.LoanFormPage), 'loans.view')
const serviceList = lazyPage(() => import('@/features/service/ServiceListPage').then((m) => m.ServiceListPage), 'service.view')
const serviceForm = lazyPage(() => import('@/features/service/ServiceFormPage').then((m) => m.ServiceFormPage), 'service.view')
const todos = lazyPage(() => import('@/features/tasks/TodosPage').then((m) => m.TodosPage), 'tasks.view')
const shopping = lazyPage(() => import('@/features/shopping/ShoppingPage').then((m) => m.ShoppingPage), 'shopping.view')
const calendar = lazyPage(() => import('@/features/calendar/CalendarPage').then((m) => m.CalendarPage))
const suggestions = lazyPage(() => import('@/features/suggestions/SuggestionsPage').then((m) => m.SuggestionsPage), 'suggestions.view')
const notifications = lazyPage(() => import('@/features/notifications/NotificationsPage').then((m) => m.NotificationsPage))
const caseGroup = lazyPage(() => import('@/features/cases/CaseGroupPage').then((m) => m.CaseGroupPage), 'cases.view')
const checks = lazyPage(() => import('@/features/checks/ChecksPage').then((m) => m.ChecksPage), 'equipment.view')
const panel = lazyPage(() => import('@/features/dashboard/PanelPage').then((m) => m.PanelPage))
const stats = lazyPage(() => import('@/features/stats/StatsPage').then((m) => m.StatsPage))
const toursList = lazyPage(() => import('@/features/tours/ToursPage').then((m) => m.ToursPage), 'events.view')
const tourDetail = lazyPage(() => import('@/features/tours/TourDetailPage').then((m) => m.TourDetailPage), 'events.view')
const schedulePrint = lazyPage(() => import('@/features/schedule/SchedulePrintPage').then((m) => m.SchedulePrintPage), 'events.view')
const eventsList = lazyPage(() => import('@/features/events/EventsListPage').then((m) => m.EventsListPage), 'events.view')
const eventDetail = lazyPage(() => import('@/features/events/EventDetailPage').then((m) => m.EventDetailPage), 'events.view')
const eventImport = lazyPage(() => import('@/features/events/import/EventImportPage').then((m) => m.EventImportPage), 'events.view')
const pack = lazyPage(() => import('@/features/pack/PackPage').then((m) => m.PackPage), 'events.view')
const quote = lazyPage(() => import('@/features/quote/QuotePage').then((m) => m.QuotePage), 'events.view')
const invoicesList = lazyPage(() => import('@/features/invoices/InvoicesPage').then((m) => m.InvoicesPage), 'offers.view')
const invoiceForm = lazyPage(() => import('@/features/invoices/InvoiceFormPage').then((m) => m.InvoiceFormPage), 'offers.edit')
const invoiceDetail = lazyPage(() => import('@/features/invoices/InvoicePage').then((m) => m.InvoicePage), 'offers.view')
const offersList = lazyPage(() => import('@/features/offers/OffersPage').then((m) => m.OffersPage), 'offers.view')
const offerEditor = lazyPage(() => import('@/features/offers/OfferEditorPage').then((m) => m.OfferEditorPage), 'offers.view')
const sharedOffer = lazyPage(() => import('@/features/offers/SharedOfferPage').then((m) => m.SharedOfferPage))
const ratingPage = lazyPage(() => import('@/features/events/RatingPage').then((m) => m.RatingPage))
const clientPortal = lazyPage(() => import('@/features/events/ClientPortalPage').then((m) => m.ClientPortalPage))
const rentalAnswer = lazyPage(() => import('@/features/rentals/RentalAnswerPage').then((m) => m.RentalAnswerPage))
const sharedDoc = lazyPage(() => import('@/features/shares/SharedDocPage').then((m) => m.SharedDocPage))
const crewInvite = lazyPage(() => import('@/features/events/CrewInvitePage').then((m) => m.CrewInvitePage))
const sharedContract = lazyPage(() => import('@/features/events/SharedContractPage').then((m) => m.SharedContractPage))
const offerPrint = lazyPage(() => import('@/features/offers/OfferPrintPage').then((m) => m.OfferPrintPage), 'offers.view')
const attendance = lazyPage(() => import('@/features/attendance/AttendancePage').then((m) => m.AttendancePage))
const inventory = lazyPage(() => import('@/features/scan/InventoryPage').then((m) => m.InventoryPage), 'equipment.view')
const bulkMove = lazyPage(() => import('@/features/scan/BulkMovePage').then((m) => m.BulkMovePage))
const bulkCodes = lazyPage(() => import('@/features/scan/BulkCodesPage').then((m) => m.BulkCodesPage), 'equipment.edit')
const qrLabels = lazyPage(() => import('@/features/scan/QrLabelsPage').then((m) => m.QrLabelsPage), 'equipment.view')
const crewSheet = lazyPage(() => import('@/features/events/CrewSheetPage').then((m) => m.CrewSheetPage), 'events.view')
const dmxPrint = lazyPage(() => import('@/features/patch/DmxPrintPage').then((m) => m.DmxPrintPage), 'events.view')
const powerLabels = lazyPage(() => import('@/features/events/PowerLabelsPage').then((m) => m.PowerLabelsPage), 'events.view')
const lightingSheet = lazyPage(() => import('@/features/patch/LightingSheetPage').then((m) => m.LightingSheetPage), 'events.view')
const templatePrint = lazyPage(() => import('@/features/patch/TemplatePrintPage').then((m) => m.TemplatePrintPage), 'events.view')
const patchTemplates = lazyPage(() => import('@/features/patch/PatchTemplatesPage').then((m) => m.PatchTemplatesPage), 'events.view')
const tapeLabels = lazyPage(() => import('@/features/labels/TapeLabelsPage').then((m) => m.TapeLabelsPage), 'equipment.view')
const patchPrint = lazyPage(() => import('@/features/patch/PatchPrintPage').then((m) => m.PatchPrintPage), 'events.view')
const eventPrint = lazyPage(() => import('@/features/events/EventPrintPage').then((m) => m.EventPrintPage), 'events.view')
const eventContract = lazyPage(() => import('@/features/events/ContractPage').then((m) => m.ContractPage), 'events.edit')
const eventForm = lazyPage(() => import('@/features/events/EventFormPage').then((m) => m.EventFormPage), 'events.view')
const audit = lazyPage(() => import('@/features/audit/AuditPage').then((m) => m.AuditPage), 'audit.view')
const staffList = lazyPage(() => import('@/features/staff/StaffPage').then((m) => m.StaffPage), 'staff.view')
const staffDetail = lazyPage(() => import('@/features/staff/StaffDetailPage').then((m) => m.StaffDetailPage), 'staff.view')
const bugsList = lazyPage(() => import('@/features/bugs/BugsPage').then((m) => m.BugsPage))
const bugReport = lazyPage(() => import('@/features/bugs/BugReportPage').then((m) => m.BugReportPage))
const technicians = lazyPage(() => import('@/features/technicians/TechniciansPage').then((m) => m.TechniciansPage))
const delay = lazyPage(() => import('@/features/delay/DelayPage').then((m) => m.DelayPage))
// Verejná stránka (aj bez prihlásenia a firmy), preto bez lazyPage.
// Prihlásenie až keď treba – prihlásený používateľ ho pri štarte nesťahuje.
const auth = async () => ({ Component: (await import('@/features/auth/AuthPage')).AuthPage })
const updatePassword = async () => ({ Component: (await import('@/features/auth/UpdatePasswordPage')).UpdatePasswordPage })
const customizeMenu = async () => ({ Component: (await import('./pages/CustomizeMenuPage')).CustomizeMenuPage })
const changelog = async () => ({ Component: (await import('@/features/changelog/ChangelogPage')).ChangelogPage })
const privacy = async () => ({ Component: (await import('@/features/legal/LegalPages')).PrivacyPage })
const cookies = async () => ({ Component: (await import('@/features/legal/LegalPages')).CookiesPage })
const terms = async () => ({ Component: (await import('@/features/legal/LegalPages')).TermsPage })
const about = async () => ({ Component: (await import('@/features/about/AboutPage')).AboutPage })
const help = async () => ({ Component: (await import('@/features/help/HelpPage')).HelpPage })
const home = async () => ({ Component: (await import('@/features/home/HomePage')).HomePage })
const welcome = lazyPage(() => import('@/features/staff/WelcomePage').then((m) => m.WelcomePage))
const partners = lazyPage(() => import('@/features/partners/PartnersPage').then((m) => m.PartnersPage), 'events.view')
const partnerDetail = lazyPage(() => import('@/features/partners/PartnerDetailPage').then((m) => m.PartnerDetailPage), 'events.view')
const stage = lazyPage(() => import('@/features/stage/StagePage').then((m) => m.StagePage), 'events.view')
const trussStorage = lazyPage(() => import('@/features/warehouse/TrussStoragePage').then((m) => m.TrussStoragePage), 'cases.view')
const warehouse = lazyPage(() => import('@/features/warehouse/WarehousePage').then((m) => m.WarehousePage), 'cases.view')
const recycleBin = lazyPage(() => import('@/features/bin/RecycleBinPage').then((m) => m.RecycleBinPage))
const payStatement = lazyPage(() => import('@/features/payouts/PayStatementPage').then((m) => m.PayStatementPage))
const payouts = lazyPage(() => import('@/features/payouts/PayoutsPage').then((m) => m.PayoutsPage))
const ordersList = lazyPage(() => import('@/features/orders/OrdersListPage').then((m) => m.OrdersListPage), 'orders.view')
const orderDetail = lazyPage(() => import('@/features/orders/OrderDetailPage').then((m) => m.OrderDetailPage), 'orders.view')
const orderForm = lazyPage(() => import('@/features/orders/OrderFormPage').then((m) => m.OrderFormPage), 'orders.view')

export const routes: RouteObject[] = [
  // Ponuka pre klienta cez odkaz – bez prihlásenia a bez menu.
  { path: 'o/:token', lazy: sharedOffer, errorElement: <RouteErrorPage /> },
  { path: 'z/:token', lazy: sharedContract, errorElement: <RouteErrorPage /> },
  { path: 'u/:token', lazy: crewInvite, errorElement: <RouteErrorPage /> },
  { path: 'h/:token', lazy: ratingPage, errorElement: <RouteErrorPage /> },
  { path: 'k/:token', lazy: clientPortal, errorElement: <RouteErrorPage /> },
  { path: 'd/:token', lazy: sharedDoc, errorElement: <RouteErrorPage /> },
  { path: 'r/:token', lazy: rentalAnswer, errorElement: <RouteErrorPage /> },
  // Úvodná stránka RigTracku (aj pre prihlásených); neprihlásený ju vidí aj na „/“.
  { path: 'home', lazy: home, errorElement: <RouteErrorPage /> },
  {
    element: <CenteredLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: 'auth', lazy: auth },
      { path: 'auth/update-password', lazy: updatePassword },
      { path: 'changelog', lazy: changelog },
      { path: 'about', lazy: about },
      { path: 'help', lazy: help },
      // Právne informácie – dostupné aj bez prihlásenia.
      { path: 'ochrana-sukromia', lazy: privacy },
      { path: 'cookies', lazy: cookies },
      { path: 'podmienky-pouzivania', lazy: terms },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <CenteredLayout />,
        children: [
          { path: 'company/select', lazy: companySelect },
          { path: 'company/create', lazy: companyCreate },
          { path: 'developer/catalog', lazy: catalogAdmin },
        ],
      },
      {
        element: <RequireCompany />,
        children: [
          // Tlačová listina stojí mimo rozloženia aplikácie, aby sa netlačilo menu.
          { path: 'loans/:id/sheet', lazy: loanSheet },
          { path: 'events/:id/print', lazy: eventPrint },
          { path: 'events/:id/contract', lazy: eventContract },
          { path: 'events/:id/patch', lazy: patchPrint },
          { path: 'events/:id/schedule', lazy: schedulePrint },
          { path: 'events/:id/dmx', lazy: dmxPrint },
          { path: 'events/:id/lighting', lazy: lightingSheet },
          { path: 'events/:id/power-labels', lazy: powerLabels },
          { path: 'events/:id/quote', lazy: quote },
          { path: 'offers/:id/print', lazy: offerPrint },
          { path: 'qr/:type', lazy: qrLabels },
          { path: 'labels/tape', lazy: tapeLabels },
          { path: 'networks/qr', lazy: wifiQrPrint },
          {
            path: '/',
            element: <AppLayout />,
            children: [
              { index: true, element: <DashboardPage /> },
              { path: 'settings', lazy: settings },
              { path: 'equipment', lazy: equipmentList },
              { path: 'equipment/new', lazy: equipmentForm },
              { path: 'equipment/new-cables', lazy: cableSet },
              // Pôvodná stránka IP / MAC je teraz v Sieťach.
              { path: 'equipment/network', element: <Navigate to="/networks" replace /> },
              { path: 'networks', lazy: networks },
              { path: 'welcome', lazy: welcome },
              { path: 'partners', lazy: partners },
              { path: 'partners/:id', lazy: partnerDetail },
              { path: 'equipment/excel', lazy: equipmentExcel },
              { path: 'equipment/capsules', lazy: capsules },
              { path: 'equipment/licenses', lazy: licenses },
              { path: 'equipment/firmware', lazy: firmware },
              { path: 'equipment/faults', lazy: eventFaults },
              { path: 'equipment/group', lazy: equipmentGroup },
              { path: 'equipment/poster', lazy: inventoryPoster },
              { path: 'equipment/availability', lazy: availability },
              { path: 'notes', lazy: notes },
              { path: 'print', lazy: printQueue },
              { path: 'print/batch', lazy: printBatch },
              { path: 'networks/print', lazy: addressPrint },
              { path: 'equipment/sold', lazy: soldPrint },
              { path: 'equipment/:id', lazy: equipmentDetail },
              { path: 'equipment/:id/presets', lazy: ampPresets },
              { path: 'equipment/:id/edit', lazy: equipmentForm },
              { path: 'cases', lazy: casesList },
              { path: 'racks', lazy: racksList },
              { path: 'racks/new', lazy: rackForm },
              { path: 'racks/:id', lazy: rackDetail },
              { path: 'racks/:id/edit', lazy: rackForm },
              { path: 'racks/:id/fit', lazy: rackEditor },
              { path: 'cases/new', lazy: caseForm },
              { path: 'cases/group', lazy: caseGroup },
              { path: 'cases/:id', lazy: caseDetail },
              { path: 'cases/:id/edit', lazy: caseForm },
              { path: 'cases/:id/label', lazy: caseLabel },
              { path: 'cases/:id/content', lazy: caseContent },
              { path: 'vehicles', lazy: vehiclesList },
              { path: 'vehicles/new', lazy: vehicleForm },
              { path: 'vehicles/:id', lazy: vehicleDetail },
              { path: 'vehicles/:id/edit', lazy: vehicleForm },
              { path: 'loans', lazy: loansList },
              { path: 'loans/new', lazy: loanForm },
              { path: 'loans/:id', lazy: loanDetail },
              { path: 'loans/:id/edit', lazy: loanForm },
              { path: 'service', lazy: serviceList },
              { path: 'service/new', lazy: serviceForm },
              { path: 'service/requests', lazy: serviceRequests },
              { path: 'service/requests/new', lazy: serviceRequestForm },
              { path: 'service/:id', lazy: serviceForm },
              { path: 'todos', lazy: todos },
              { path: 'office', lazy: office },
              { path: 'incidents', lazy: incidents },
              { path: 'shopping', lazy: shopping },
              { path: 'calendar', lazy: calendar },
              { path: 'move', lazy: bulkMove },
              { path: 'codes', lazy: bulkCodes },
              { path: 'inventory', lazy: inventory },
              { path: 'suggestions', lazy: suggestions },
              { path: 'notifications', lazy: notifications },
              { path: 'panel', lazy: panel },
              { path: 'checks', lazy: checks },
              { path: 'patch', lazy: patchTemplates },
              { path: 'patch/:id/print', lazy: templatePrint },
              { path: 'stats', lazy: stats },
              { path: 'attendance', lazy: attendance },
              { path: 'report', lazy: report },
              { path: 'events', lazy: eventsList },
              { path: 'tours', lazy: toursList },
              { path: 'tours/:id', lazy: tourDetail },
              { path: 'offers', lazy: offersList },
              { path: 'invoices', lazy: invoicesList },
              { path: 'invoices/new', lazy: invoiceForm },
              { path: 'invoices/:id', lazy: invoiceDetail },
              { path: 'offers/:id', lazy: offerEditor },
              { path: 'events/new', lazy: eventForm },
              { path: 'events/:id', lazy: eventDetail },
              { path: 'events/:id/stage-plot', lazy: stagePlotEditor },
              { path: 'events/:id/synoptic', lazy: synopticEditor },
              { path: 'events/:id/rf', lazy: rfPlanEditor },
              { path: 'events/:id/site', lazy: sitePlanEditor },
              { path: 'events/:id/edit', lazy: eventForm },
              { path: 'events/:id/pack', lazy: pack },
              { path: 'events/:id/crew', lazy: crewSheet },
              { path: 'events/:id/import', lazy: eventImport },
              { path: 'audit', lazy: audit },
              { path: 'payouts', lazy: payouts },
              { path: 'payouts/statement', lazy: payStatement },
              { path: 'profit', lazy: profit },
              { path: 'admin/recycle-bin', lazy: recycleBin },
              { path: 'warehouse', lazy: warehouse },
              { path: 'warehouse/truss', lazy: trussStorage },
              { path: 'stage', lazy: stage },
              { path: 'technicians', lazy: technicians },
              { path: 'delay', lazy: delay },
              { path: 'led', lazy: led },
              { path: 'calculators', lazy: calculators },
              { path: 'dmx', lazy: dmx },
              { path: 'bugs', lazy: bugsList },
              { path: 'bugs/new', lazy: bugReport },
              { path: 'staff', lazy: staffList },
              { path: 'staff/:key', lazy: staffDetail },
              { path: 'orders', lazy: ordersList },
              { path: 'orders/new', lazy: orderForm },
              { path: 'orders/stats', lazy: orderStats },
              { path: 'orders/review', lazy: orderReview },
              { path: 'orders/:id', lazy: orderDetail },
              { path: 'more', element: <MorePage /> },
              { path: 'more/customize', lazy: customizeMenu },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]

// Na GitHub Pages beží appka v podpriečinku (BASE_URL = „/RigTrack/“); router ho potrebuje bez koncovej lomky.
export const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' })
