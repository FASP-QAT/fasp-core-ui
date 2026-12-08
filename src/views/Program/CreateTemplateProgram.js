import jexcel from 'jspreadsheet';
import moment from 'moment';
import React, { Component } from 'react';
import Select from 'react-select';
import 'react-select/dist/react-select.min.css';
import { ProgressBar, Step } from "react-step-progress-bar";
import "../../../node_modules/react-step-progress-bar/styles.css";
import {
    Button,
    Card,
    CardBody,
    Col,
    FormFeedback,
    FormGroup,
    Input,
    Label,
    Row
} from 'reactstrap';
import "../../../node_modules/jspreadsheet/dist/jspreadsheet.css";
import "../../../node_modules/jsuites/dist/jsuites.css";
import { checkValidtion, inValid, onOpenFilter, positiveValidation } from "../../CommonComponent/JExcelCommonFunctions.js";
import { Capitalize } from '../../CommonComponent/JavascriptCommonFunctions';
import getLabelText from '../../CommonComponent/getLabelText';
import {
    ACTUAL_CONSUMPTION_TYPE,
    API_URL,
    APPROVED_SHIPMENT_STATUS,
    ARRIVED_SHIPMENT_STATUS,
    DELIVERED_SHIPMENT_STATUS,
    JEXCEL_DATE_FORMAT,
    JEXCEL_DECIMAL_NO_REGEX_LONG,
    JEXCEL_INTEGER_REGEX,
    JEXCEL_MONTH_PICKER_FORMAT,
    JEXCEL_PAGINATION_OPTION,
    JEXCEL_PRO_KEY,
    MAX_DATE_RESTRICTION_IN_DATA_ENTRY,
    MIN_DATE_RESTRICTION_IN_DATA_ENTRY,
    SHIPPED_SHIPMENT_STATUS,
    SUBMITTED_SHIPMENT_STATUS
} from "../../Constants";
import BudgetService from '../../api/BudgetService';
import CurrencyService from '../../api/CurrencyService';
import DataSourceService from '../../api/DataSourceService';
import DropdownService from '../../api/DropdownService';
import HealthAreaService from "../../api/HealthAreaService";
import ProgramService from "../../api/ProgramService";
import RealmCountryService from '../../api/RealmCountryService';
import ShipmentStatusService from '../../api/ShipmentStatusService';
import i18n from '../../i18n';
import AuthenticationService from '../Common/AuthenticationService.js';
import AuthenticationServiceComponent from '../Common/AuthenticationServiceComponent';
import MapPlanningUnits from './MapPlanningUnits';

/**
 * Component for creating a Template Program in the Supply Plan (SP) module.
 * Matches ProgramOnboarding / StepSix UI and includes 5 tabs:
 *  1. Program Details
 *  2. Planning Units (reuses MapPlanningUnits)
 *  3. Consumption (jexcel table with validation)
 *  4. Inventory (jexcel table with validation)
 *  5. Shipment (jexcel table with validation)
 */
export default class CreateTemplateProgram extends Component {
    constructor(props) {
        super(props);
        this.state = {
            currentStep: 1,
            loading: true,
            lang: localStorage.getItem('lang') || 'en',
            message: '',
            messageColor: 'red',
            errors: {},
            program: {
                uniqueCode: '',
                programCode: '',
                label: {
                    label_en: '',
                    label_sp: '',
                    label_pr: '',
                    label_fr: ''
                },
                realm: {
                    realmId: ''
                },
                realmCountry: {
                    realmCountryId: ''
                },
                organisation: {
                    id: ''
                },
                programManager: {
                    userId: '',
                    label: {
                        label_en: '',
                        label_sp: '',
                        label_pr: '',
                        label_fr: ''
                    }
                },
                airFreightPerc: '',
                seaFreightPerc: '',
                roadFreightPerc: '',
                noOfMonthsInPastForBottomDashboard: '',
                noOfMonthsInFutureForBottomDashboard: '',
                draftToSubmittedLeadTime: '',
                plannedToDraftLeadTime: '',
                submittedToApprovedLeadTime: '',
                approvedToShippedLeadTime: '',
                monthsInFutureForAmc: '',
                monthsInPastForAmc: '',
                shippedToArrivedByAirLeadTime: '',
                shippedToArrivedBySeaLeadTime: '',
                shippedToArrivedByRoadLeadTime: '',
                arrivedToDeliveredLeadTime: '',
                plannedToSubmittedLeadTime: '',
                programNotes: '',
                regionArray: [],
                healthAreaArray: [],
                procurementAgents: [],
                fundingSources: [],
                programPlanningUnits: [],
                programTypeId: 1
            },
            realmList: [],
            realmCountryList: [],
            healthAreaList: [],
            organisationList: [],
            regionList: [],
            programManagerList: [],
            procurementAgentList: [],
            fundingSourceList: [],
            dataSourceList: [],
            realmCountryPlanningUnitList: [],
            shipmentStatusList: [],
            budgetList: [],
            currencyList: [],
            selectedHealthAreas: [],
            selectedRegions: [],
            selectedProcurementAgents: [],
            selectedFundingSources: [],
            realmCountryCode: '',
            healthAreaCode: '',
            organisationCode: '',
            consumptionEl: null,
            inventoryEl: null,
            shipmentEl: null
        };

        this.goToStep = this.goToStep.bind(this);
        this.dataChange = this.dataChange.bind(this);
        this.removeMessageText = this.removeMessageText.bind(this);
        this.handleSubmit = this.handleSubmit.bind(this);
    }

    componentDidMount() {
        let { program } = this.state;
        let realmId = AuthenticationService.getRealmId();
        if (realmId != -1) {
            program.realm.realmId = realmId;
            this.setState({ program }, () => {
                this.loadRealmDependentDropdowns(realmId);
                if (this.refs.child) {
                    this.refs.child.getRealmId();
                }
            });
        }

        HealthAreaService.getRealmList()
            .then(response => {
                if (response.status == 200) {
                    const listArray = response.data || [];
                    listArray.sort((a, b) =>
                        getLabelText(a.label, this.state.lang).toUpperCase() >
                            getLabelText(b.label, this.state.lang).toUpperCase()
                            ? 1
                            : -1
                    );
                    this.setState({ realmList: listArray, loading: false });
                } else {
                    this.setState({ message: response.data.messageCode, loading: false });
                }
            })
            .catch(error => this.handleApiError(error));

        this.loadCommonMasterDropdowns();
    }

    handleApiError(error) {
        if (error.message === "Network Error") {
            this.setState({
                message: API_URL.includes("uat")
                    ? i18n.t("static.common.uatNetworkErrorMessage")
                    : API_URL.includes("demo")
                        ? i18n.t("static.common.demoNetworkErrorMessage")
                        : i18n.t("static.common.prodNetworkErrorMessage"),
                loading: false
            });
        } else {
            switch (error.response ? error.response.status : "") {
                case 401:
                    this.props.history.push(`/login/static.message.sessionExpired`);
                    break;
                case 403:
                    this.props.history.push(`/accessDenied`);
                    break;
                case 409:
                    this.setState({
                        message: i18n.t('static.common.accessDenied'),
                        loading: false
                    });
                    break;
                case 404:
                case 406:
                case 412:
                case 500:
                    this.setState({
                        message: error.response.data.messageCode,
                        loading: false
                    });
                    break;
                default:
                    this.setState({
                        message: 'static.unkownError',
                        loading: false
                    });
                    break;
            }
        }
    }

    loadRealmDependentDropdowns(realmId) {
        if (!realmId) return;

        DropdownService.getRealmCountryDropdownList(realmId)
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).sort((a, b) =>
                        getLabelText(a.label, this.state.lang).toUpperCase() >
                            getLabelText(b.label, this.state.lang).toUpperCase()
                            ? 1
                            : -1
                    );
                    this.setState({ realmCountryList: list });
                }
            })
            .catch(error => this.handleApiError(error));

        DropdownService.getHealthAreaDropdownList(realmId)
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        value: item.id,
                        label: getLabelText(item.label, this.state.lang),
                        code: item.code
                    }));
                    list.sort((a, b) => (a.label.toUpperCase() > b.label.toUpperCase() ? 1 : -1));
                    this.setState({ healthAreaList: list });
                }
            })
            .catch(error => this.handleApiError(error));

        ProgramService.getProgramManagerList(realmId)
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).sort((a, b) =>
                        a.username.toUpperCase() > b.username.toUpperCase() ? 1 : -1
                    );
                    this.setState({ programManagerList: list });
                }
            })
            .catch(error => this.handleApiError(error));
    }

    loadCountryDependentDropdowns(realmCountryId) {
        if (!realmCountryId) return;

        DropdownService.getOrganisationListByRealmCountryId(realmCountryId)
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).sort((a, b) =>
                        getLabelText(a.label, this.state.lang).toUpperCase() >
                            getLabelText(b.label, this.state.lang).toUpperCase()
                            ? 1
                            : -1
                    );
                    this.setState({ organisationList: list });
                }
            })
            .catch(error => this.handleApiError(error));

        ProgramService.getRegionList(realmCountryId)
            .then(response => {
                if (response.status == 200) {
                    const regList = (response.data || []).map(item => ({
                        value: item.regionId,
                        id: item.regionId,
                        name: getLabelText(item.label, this.state.lang),
                        label: getLabelText(item.label, this.state.lang)
                    }));
                    this.setState({ regionList: regList });
                }
            })
            .catch(error => this.handleApiError(error));

        RealmCountryService.getRealmCountryPlanningUnitAllByrealmCountryId(realmCountryId)
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        id: item.realmCountryPlanningUnitId,
                        name: getLabelText(item.label, this.state.lang),
                        conversionMethod: item.conversionMethod,
                        conversionNumber: item.conversionNumber,
                        multiplier: item.multiplier
                    }));
                    this.setState({ realmCountryPlanningUnitList: list });
                }
            })
            .catch(() => { });
    }

    loadCommonMasterDropdowns() {
        DropdownService.getProcurementAgentDropdownList()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        value: item.id,
                        id: item.id,
                        label: getLabelText(item.label, this.state.lang),
                        name: getLabelText(item.label, this.state.lang)
                    }));
                    list.sort((a, b) => (a.label.toUpperCase() > b.label.toUpperCase() ? 1 : -1));
                    this.setState({ procurementAgentList: list });
                }
            })
            .catch(error => this.handleApiError(error));

        DropdownService.getFundingSourceDropdownList()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        value: item.id,
                        id: item.id,
                        label: getLabelText(item.label, this.state.lang),
                        name: getLabelText(item.label, this.state.lang)
                    }));
                    list.sort((a, b) => (a.label.toUpperCase() > b.label.toUpperCase() ? 1 : -1));
                    this.setState({ fundingSourceList: list });
                }
            })
            .catch(error => this.handleApiError(error));

        DataSourceService.getAllDataSourceList()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        id: item.dataSourceId,
                        name: getLabelText(item.label, this.state.lang),
                        dataSourceTypeId: item.dataSourceType ? item.dataSourceType.id : null
                    }));
                    this.setState({ dataSourceList: list });
                }
            })
            .catch(() => { });

        ShipmentStatusService.getShipmentStatusListActive()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        id: item.shipmentStatusId,
                        name: getLabelText(item.label, this.state.lang)
                    }));
                    this.setState({ shipmentStatusList: list });
                }
            })
            .catch(() => { });

        BudgetService.getBudgetList()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        id: item.budgetId,
                        name: getLabelText(item.label, this.state.lang)
                    }));
                    this.setState({ budgetList: list });
                }
            })
            .catch(() => { });

        CurrencyService.getCurrencyListActive()
            .then(response => {
                if (response.status == 200) {
                    const list = (response.data || []).map(item => ({
                        id: item.currencyId,
                        name: getLabelText(item.label, this.state.lang)
                    }));
                    this.setState({ currencyList: list });
                }
            })
            .catch(() => { });
    }

    removeMessageText() {
        this.setState({ message: '' });
    }

    dataChange(event) {
        let { program, errors } = this.state;
        const { name, value } = event.target;
        delete errors[name];

        if (name === "programName") {
            program.label.label_en = value;
        } else if (name === "realmId") {
            program.realm.realmId = value;
            program.realmCountry.realmCountryId = '';
            program.organisation.id = '';
            program.healthAreaArray = [];
            program.regionArray = [];
            this.setState({
                selectedHealthAreas: [],
                selectedRegions: [],
                organisationList: [],
                regionList: []
            });
            this.loadRealmDependentDropdowns(value);
            if (this.refs.child) {
                this.refs.child.getRealmId();
            }
        } else if (name === "realmCountryId") {
            program.realmCountry.realmCountryId = value;
            program.organisation.id = '';
            program.regionArray = [];
            const countryObj = this.state.realmCountryList.find(c => String(c.id) === String(value));
            const realmCountryCode = countryObj && countryObj.code ? countryObj.code : '';
            this.setState({
                realmCountryCode,
                selectedRegions: []
            });
            this.loadCountryDependentDropdowns(value);
        } else if (name === "organisationId") {
            program.organisation.id = value;
            const orgObj = this.state.organisationList.find(o => String(o.id) === String(value));
            const organisationCode = orgObj && orgObj.code ? orgObj.code : '';
            this.setState({ organisationCode });
        } else if (name === "userId") {
            program.programManager.userId = value;
        } else if (name === "programCode1") {
            program.programCode = value.toUpperCase();
        } else if (name === "programNotes") {
            program.programNotes = value;
        } else {
            program[name] = value;
        }

        this.setState({ program, errors });
    }

    handleMultiSelectChange(field, selectedOptions) {
        let { program, errors } = this.state;
        const values = (selectedOptions || []).map(o => o.value);
        if (field === 'healthAreaArray') {
            program.healthAreaArray = values;
            const firstCode = selectedOptions && selectedOptions.length > 0 && selectedOptions[0].code ? selectedOptions[0].code : '';
            this.setState({ selectedHealthAreas: selectedOptions || [], healthAreaCode: firstCode });
        } else if (field === 'regionArray') {
            program.regionArray = values;
            this.setState({ selectedRegions: selectedOptions || [] });
        } else if (field === 'procurementAgents') {
            program.procurementAgents = values;
            this.setState({ selectedProcurementAgents: selectedOptions || [] });
        } else if (field === 'fundingSources') {
            program.fundingSources = values;
            this.setState({ selectedFundingSources: selectedOptions || [] });
        }
        delete errors[field];
        this.setState({ program, errors });
    }

    validateProgramDetails() {
        const { program } = this.state;
        const errors = {};
        if (!program.realm.realmId) errors.realmId = i18n.t('static.common.realmtext');
        if (!program.realmCountry.realmCountryId) errors.realmCountryId = i18n.t('static.program.validcountrytext');
        if (!program.healthAreaArray || program.healthAreaArray.length === 0) errors.healthAreaArray = i18n.t('static.program.validhealthareatext');
        if (!program.organisation.id) errors.organisationId = i18n.t('static.program.validorganisationtext');
        if (!program.regionArray || program.regionArray.length === 0) errors.regionArray = i18n.t('static.program.validregiontext');
        if (!program.label.label_en || !program.label.label_en.trim()) errors.programName = i18n.t('static.program.validprogramtext');
        if (!program.programManager.userId) errors.userId = i18n.t('static.program.validmanagertext');
        if (!program.procurementAgents || program.procurementAgents.length === 0) errors.procurementAgents = i18n.t('static.procurementAgent.selectProcurementAgent');
        if (!program.fundingSources || program.fundingSources.length === 0) errors.fundingSources = i18n.t('static.fundingSource.selectFundingSource');
        if (program.airFreightPerc === '') errors.airFreightPerc = i18n.t('static.program.validairfreighttext');
        if (program.seaFreightPerc === '') errors.seaFreightPerc = i18n.t('static.program.validseafreighttext');
        if (program.roadFreightPerc === '') errors.roadFreightPerc = i18n.t('static.program.validroadfreighttext');
        if (program.plannedToSubmittedLeadTime === '') errors.plannedToSubmittedLeadTime = i18n.t('static.program.validplantosubmittext');
        if (program.submittedToApprovedLeadTime === '') errors.submittedToApprovedLeadTime = i18n.t('static.program.validsubmittoapprovetext');
        if (program.approvedToShippedLeadTime === '') errors.approvedToShippedLeadTime = i18n.t('static.program.validapprovetoshiptext');
        if (program.shippedToArrivedByAirLeadTime === '') errors.shippedToArrivedByAirLeadTime = i18n.t('static.realmcountry.shippedToArrivedAirLeadTimeText');
        if (program.shippedToArrivedBySeaLeadTime === '') errors.shippedToArrivedBySeaLeadTime = i18n.t('static.realmcountry.shippedToArrivedSeaLeadTimeText');
        if (program.shippedToArrivedByRoadLeadTime === '') errors.shippedToArrivedByRoadLeadTime = i18n.t('static.realmcountry.shippedToArrivedRoadLeadTimeText');
        if (program.arrivedToDeliveredLeadTime === '') errors.arrivedToDeliveredLeadTime = i18n.t('static.realmcountry.arrivedToDeliveredLeadTimeText');
        this.setState({ errors });
        return Object.keys(errors).length === 0;
    }

    formatDataEntryJexcel(containerId, instance) {
        const container = document.getElementById(containerId);
        if (!container || !instance || !instance.worksheets || !instance.worksheets[0]) return;
        const elInstance = instance.worksheets[0];
        elInstance.hideIndex(0);
        try {
            const pagination = container.querySelector('.jss_pagination');
            const searchContainer = container.querySelector('.jss_search_container');
            if (pagination) pagination.classList.add('row');
            if (pagination) {
                if (pagination.lastChild) pagination.lastChild.classList.add('order-3');
                if (pagination.firstChild) pagination.firstChild.classList.add('order-2', 'mr-auto', 'pl-0');
            }
            if (searchContainer) {
                const searchDiv = searchContainer.childNodes[1];
                if (searchDiv && searchDiv.childNodes[0]) {
                    try { searchDiv.removeChild(searchDiv.childNodes[0]); } catch (e) { }
                }
                const searchInput = searchContainer.querySelector('.jss_search');
                if (searchInput) searchInput.placeholder = i18n.t('static.jexcel.search');
                if (!searchContainer.querySelector('.jexcel_clear_btn')) {
                    const clearBtn = document.createElement('button');
                    clearBtn.type = "button";
                    clearBtn.classList.add('btn-default', 'btn', 'jexcel_clear_btn');
                    clearBtn.appendChild(document.createTextNode(i18n.t('static.jexcel.clear')));
                    clearBtn.onclick = () => {
                        if (searchInput) searchInput.value = "";
                        elInstance.search('');
                    };
                    searchContainer.appendChild(clearBtn);
                }
                if (pagination && searchContainer.firstChild) {
                    const filter = searchContainer.firstChild;
                    filter.classList.add('order-1', 'pr-1', 'ml-2');
                    pagination.appendChild(filter);
                }
            }
            const pageSelect = container.querySelector('.jss_pagination_dropdown');
            if (pageSelect && pageSelect.options[3]) {
                pageSelect.options[3].innerHTML = "All";
            }
            const tableContainer = container.querySelector('.jss_table_container');
            if (tableContainer && tableContainer.firstChild && tableContainer.firstChild.nextSibling) {
                tableContainer.firstChild.nextSibling.classList.remove('jss_scrollX');
            }
        } catch (e) { }
    }

    validateConsumptionJexcel() {
        const el = this.state.consumptionEl;
        if (!el) return true;
        let valid = true;
        const json = el.getJson(null, false) || [];
        const seenKeys = new Map();

        for (let y = 0; y < json.length; y++) {
            const rowData = el.getRowData(y);
            // Required text fields
            if (!checkValidtion("text", "A", y, rowData[0], el)) valid = false;
            if (!checkValidtion("dateWithInvalidDataEntry", "B", y, rowData[1], el, "", "", "", 1)) {
                valid = false;
            } else if (
                Number(rowData[3]) === ACTUAL_CONSUMPTION_TYPE &&
                moment(rowData[1]).format("YYYY-MM") > moment(Date.now()).format("YYYY-MM") &&
                String(rowData[11]) === "true"
            ) {
                inValid("D", y, i18n.t('static.supplyPlan.noActualConsumptionForFuture'), el);
                valid = false;
            } else {
                positiveValidation("D", y, el);
            }
            if (!checkValidtion("text", "C", y, rowData[2], el)) valid = false;
            if (!checkValidtion("text", "D", y, rowData[3], el)) valid = false;
            if (!checkValidtion("text", "E", y, rowData[4], el)) valid = false;
            if (!checkValidtion("text", "F", y, rowData[5], el)) valid = false;

            const qtyVal = (rowData[6] !== undefined && rowData[6] !== null) ? rowData[6].toString().replace(/,/g, '') : '';
            if (!checkValidtion("number", "G", y, qtyVal, el, JEXCEL_DECIMAL_NO_REGEX_LONG, 1, 1)) valid = false;

            if (rowData[9] !== "" && rowData[9] !== null && rowData[9] !== undefined) {
                const daysVal = rowData[9].toString().replace(/,/g, '');
                if (!checkValidtion("number", "J", y, daysVal, el, JEXCEL_INTEGER_REGEX, 1, 1)) valid = false;
            } else {
                positiveValidation("J", y, el);
            }

            // Duplicate check (PU + Month + Region + ConsumptionType + AlternatePU)
            const dupKey = `${rowData[0]}|${moment(rowData[1]).format("YYYY-MM")}|${rowData[2]}|${rowData[3]}|${rowData[5]}`;
            if (rowData[0] && rowData[1] && rowData[2] && rowData[3] && rowData[5]) {
                if (seenKeys.has(dupKey)) {
                    inValid("F", y, i18n.t('static.supplyPlan.duplicateConsumption'), el);
                    inValid("F", seenKeys.get(dupKey), i18n.t('static.supplyPlan.duplicateConsumption'), el);
                    valid = false;
                } else {
                    seenKeys.set(dupKey, y);
                }
            }
        }
        return valid;
    }

    validateInventoryJexcel() {
        const el = this.state.inventoryEl;
        if (!el) return true;
        let valid = true;
        const json = el.getJson(null, false) || [];
        const seenKeys = new Map();

        for (let y = 0; y < json.length; y++) {
            const rowData = el.getRowData(y);
            if (!checkValidtion("text", "A", y, rowData[0], el)) valid = false;
            if (!checkValidtion("dateWithInvalidDataEntry", "B", y, rowData[1], el, "", "", "", 1)) {
                valid = false;
            } else if (Number(rowData[5]) === 1 && moment(rowData[1]).format("YYYY-MM") > moment(Date.now()).format("YYYY-MM")) {
                inValid("B", y, i18n.t('static.inventory.notAllowedForFutureMonths'), el);
                valid = false;
            } else {
                positiveValidation("B", y, el);
            }
            if (!checkValidtion("text", "C", y, rowData[2], el)) valid = false;
            if (!checkValidtion("text", "D", y, rowData[3], el)) valid = false;
            if (!checkValidtion("text", "E", y, rowData[4], el)) valid = false;
            if (!checkValidtion("text", "F", y, rowData[5], el)) valid = false;

            if (Number(rowData[5]) === 2) {
                const adjVal = (rowData[6] !== undefined && rowData[6] !== null) ? rowData[6].toString().replace(/,/g, '') : '';
                if (!checkValidtion("text", "G", y, adjVal, el)) valid = false;
                positiveValidation("H", y, el);
            } else {
                const actVal = (rowData[7] !== undefined && rowData[7] !== null) ? rowData[7].toString().replace(/,/g, '') : '';
                if (!checkValidtion("number", "H", y, actVal, el, JEXCEL_DECIMAL_NO_REGEX_LONG, 1, 1)) valid = false;
                positiveValidation("G", y, el);
            }

            // Duplicate check for Actual Inventory (PU + Month + Region + DataSource + AlternatePU)
            if (Number(rowData[5]) === 1 && rowData[0] && rowData[1] && rowData[2] && rowData[3] && rowData[4]) {
                const dupKey = `${rowData[0]}|${moment(rowData[1]).format("YYYY-MM")}|${rowData[2]}|${rowData[3]}|${rowData[4]}`;
                if (seenKeys.has(dupKey)) {
                    inValid("E", y, i18n.t('static.supplyPlan.duplicateInventory'), el);
                    inValid("E", seenKeys.get(dupKey), i18n.t('static.supplyPlan.duplicateInventory'), el);
                    valid = false;
                } else {
                    seenKeys.set(dupKey, y);
                }
            }
        }
        return valid;
    }

    validateShipmentJexcel() {
        const el = this.state.shipmentEl;
        if (!el) return true;
        let valid = true;
        const json = el.getJson(null, false) || [];

        for (let y = 0; y < json.length; y++) {
            const rowData = el.getRowData(y);
            if (!checkValidtion("text", "C", y, rowData[2], el)) valid = false;
            if (!checkValidtion("text", "D", y, rowData[3], el)) valid = false;
            if (!checkValidtion("dateWithInvalidDataEntry", "E", y, rowData[4], el, "", "", "", 4)) valid = false;
            if (!checkValidtion("text", "F", y, rowData[5], el)) valid = false;
            if (!checkValidtion("text", "G", y, rowData[6], el)) valid = false;
            if (!checkValidtion("text", "J", y, rowData[9], el)) valid = false;

            const qtyVal = (rowData[10] !== undefined && rowData[10] !== null) ? rowData[10].toString().replace(/,/g, '') : '';
            if (!checkValidtion("number", "K", y, qtyVal, el, JEXCEL_DECIMAL_NO_REGEX_LONG, 1, 0)) valid = false;

            if (!checkValidtion("text", "O", y, rowData[14], el)) valid = false;

            const statusId = Number(rowData[3]);
            const budgetRequired = [
                SUBMITTED_SHIPMENT_STATUS,
                APPROVED_SHIPMENT_STATUS,
                SHIPPED_SHIPMENT_STATUS,
                ARRIVED_SHIPMENT_STATUS,
                DELIVERED_SHIPMENT_STATUS
            ].includes(statusId);
            if (budgetRequired) {
                if (!checkValidtion("text", "P", y, rowData[15], el)) valid = false;
            } else {
                positiveValidation("P", y, el);
            }

            if (!checkValidtion("text", "Q", y, rowData[16], el)) valid = false;
            if (!checkValidtion("text", "W", y, rowData[22], el)) valid = false;
        }
        return valid;
    }

    getPlanningUnitOptionsForJexcel() {
        if (this.refs.child && this.refs.child.el) {
            try {
                const json = this.refs.child.el.getJson(null, false) || [];
                const puDropdown = this.refs.child.state.dropdownList || this.refs.child.state.planningUnitList || [];
                return json
                    .filter(row => row[1] !== "" && row[1] !== undefined)
                    .map(row => {
                        const match = puDropdown.find(p => String(p.id) === String(row[1]));
                        return {
                            id: row[1],
                            name: match ? match.name : String(row[1])
                        };
                    });
            } catch (e) {
                return [];
            }
        }
        return [];
    }

    getRegionOptionsForJexcel() {
        return (this.state.selectedRegions || []).map(r => ({
            id: r.value,
            name: r.label
        }));
    }

    goToStep(step) {
        if (this.state.currentStep === step) return;
        this.setState({ currentStep: step, message: '' }, () => {
            if (step === 3) {
                setTimeout(() => this.buildConsumptionJexcel(), 50);
            } else if (step === 4) {
                setTimeout(() => this.buildInventoryJexcel(), 50);
            } else if (step === 5) {
                setTimeout(() => this.buildShipmentJexcel(), 50);
            }
        });
    }

    buildConsumptionJexcel() {
        const container = document.getElementById('templateConsumptionTableDiv');
        if (!container) return;

        let existingData = [];
        if (this.state.consumptionEl) {
            try {
                existingData = this.state.consumptionEl.getJson(null, false);
            } catch (e) {
                existingData = [];
            }
            jexcel.destroy(container, true);
        }

        const puOptions = this.getPlanningUnitOptionsForJexcel();
        const regionOptions = this.getRegionOptionsForJexcel();
        const dataSourceOptions = this.state.dataSourceList;
        const rcpuOptions = this.state.realmCountryPlanningUnitList;

        const data = existingData && existingData.length > 0
            ? existingData
            : [[
                puOptions.length === 1 ? puOptions[0].id : '',
                moment().startOf('month').format('YYYY-MM-DD'),
                regionOptions.length === 1 ? regionOptions[0].id : '',
                '',
                '',
                rcpuOptions.length === 1 ? rcpuOptions[0].id : '',
                '',
                '',
                '',
                '',
                '',
                true
            ]];

        const options = {
            data,
            columnDrag: false,
            columns: [
                { type: 'autocomplete', title: i18n.t('static.supplyPlan.qatProduct'), width: 150, source: puOptions },
                {
                    title: i18n.t('static.pipeline.consumptionDate'),
                    type: 'calendar',
                    options: {
                        format: JEXCEL_MONTH_PICKER_FORMAT,
                        type: 'year-month-picker',
                        validRange: [
                            moment(MIN_DATE_RESTRICTION_IN_DATA_ENTRY).startOf('month').format("YYYY-MM-DD"),
                            moment(Date.now()).add(MAX_DATE_RESTRICTION_IN_DATA_ENTRY, 'years').endOf('month').format("YYYY-MM-DD")
                        ]
                    },
                    width: 110
                },
                { title: i18n.t('static.region.region'), type: 'autocomplete', source: regionOptions, width: 110 },
                {
                    type: 'autocomplete',
                    title: i18n.t('static.consumption.consumptionType'),
                    source: [
                        { id: 1, name: i18n.t('static.consumption.actual') },
                        { id: 2, name: i18n.t('static.consumption.forcast') }
                    ],
                    width: 110
                },
                { title: i18n.t('static.inventory.dataSource'), type: 'autocomplete', source: dataSourceOptions, width: 120 },
                { title: i18n.t('static.supplyPlan.alternatePlanningUnit'), type: 'autocomplete', source: rcpuOptions, width: 150 },
                { title: i18n.t('static.supplyPlan.quantityCountryProduct'), type: 'numeric', textEditor: true, mask: '#,##', decimal: '.', disabledMaskOnEdition: true, width: 120 },
                { title: i18n.t('static.unit.multiplierFromARUTOPU'), type: 'text', width: 90, readOnly: true },
                { title: i18n.t('static.supplyPlan.quantityPU'), type: 'numeric', mask: '#,##', decimal: '.', width: 120, readOnly: true },
                { title: i18n.t('static.consumption.daysofstockout'), type: 'numeric', mask: '#,##', decimal: '.', disabledMaskOnEdition: true, textEditor: true, width: 90 },
                { title: i18n.t('static.program.notes'), type: 'text', width: 250 },
                { title: i18n.t('static.inventory.active'), type: 'checkbox', width: 80 }
            ],
            pagination: localStorage.getItem("sesRecordCount"),
            paginationOptions: JEXCEL_PAGINATION_OPTION,
            position: 'top',
            search: true,
            columnSorting: true,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: true,
            allowInsertRow: true,
            allowManualInsertRow: false,
            allowExport: false,
            copyCompatibility: true,
            parseFormulas: true,
            filters: true,
            onload: (instance) => this.formatDataEntryJexcel('templateConsumptionTableDiv', instance),
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onchange: (instance, cell, x, y, value) => {
                const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
                const colIdx = parseInt(x, 10);
                if (colLetters[colIdx]) {
                    instance.setStyle(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "background-color", "transparent");
                    instance.setComments(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "");
                }
                if (colIdx === 0) {
                    instance.setValueFromCoords(5, y, '', true);
                    instance.setValueFromCoords(7, y, '', true);
                    instance.setValueFromCoords(8, y, '', true);
                } else if (colIdx === 3) {
                    instance.setValueFromCoords(4, y, '', true);
                } else if (colIdx === 5) {
                    const rcpu = this.state.realmCountryPlanningUnitList.find(c => String(c.id) === String(value));
                    if (rcpu) {
                        const multText = (rcpu.conversionMethod == 1 ? "*" : "/") + rcpu.conversionNumber;
                        instance.setValueFromCoords(7, y, multText, true);
                        const qty = parseFloat((instance.getValueFromCoords(6, y) || '0').toString().replace(/,/g, '')) || 0;
                        instance.setValueFromCoords(8, y, Math.round(qty * (rcpu.multiplier || 1)), true);
                    }
                } else if (colIdx === 6) {
                    const rcpuId = instance.getValueFromCoords(5, y);
                    const rcpu = this.state.realmCountryPlanningUnitList.find(c => String(c.id) === String(rcpuId));
                    const mult = rcpu && rcpu.multiplier ? rcpu.multiplier : 1;
                    const qty = parseFloat((value || '0').toString().replace(/,/g, '')) || 0;
                    instance.setValueFromCoords(8, y, Math.round(qty * mult), true);
                }
            }
        };

        const el = jexcel(container, options);
        this.setState({ consumptionEl: el });
    }

    addConsumptionRow = () => {
        if (!this.state.consumptionEl) return;
        this.state.consumptionEl.insertRow(['', moment().startOf('month').format('YYYY-MM-DD'), '', '', '', '', '', '', '', '', '', true]);
    }

    buildInventoryJexcel() {
        const container = document.getElementById('templateInventoryTableDiv');
        if (!container) return;

        let existingData = [];
        if (this.state.inventoryEl) {
            try {
                existingData = this.state.inventoryEl.getJson(null, false);
            } catch (e) {
                existingData = [];
            }
            jexcel.destroy(container, true);
        }

        const puOptions = this.getPlanningUnitOptionsForJexcel();
        const regionOptions = this.getRegionOptionsForJexcel();
        const dataSourceOptions = this.state.dataSourceList;
        const rcpuOptions = this.state.realmCountryPlanningUnitList;

        const data = existingData && existingData.length > 0
            ? existingData
            : [[
                puOptions.length === 1 ? puOptions[0].id : '',
                moment().startOf('month').format('YYYY-MM-DD'),
                regionOptions.length === 1 ? regionOptions[0].id : '',
                '',
                rcpuOptions.length === 1 ? rcpuOptions[0].id : '',
                1,
                '',
                '',
                '',
                '',
                '',
                '',
                true
            ]];

        const options = {
            data,
            columnDrag: false,
            columns: [
                { type: 'autocomplete', title: i18n.t('static.supplyPlan.qatProduct'), width: 150, source: puOptions },
                {
                    title: i18n.t('static.inventory.inventoryDate'),
                    type: 'calendar',
                    options: {
                        format: JEXCEL_MONTH_PICKER_FORMAT,
                        type: 'year-month-picker',
                        validRange: [
                            moment(MIN_DATE_RESTRICTION_IN_DATA_ENTRY).startOf('month').format("YYYY-MM-DD"),
                            moment(Date.now()).add(MAX_DATE_RESTRICTION_IN_DATA_ENTRY, 'years').endOf('month').format("YYYY-MM-DD")
                        ]
                    },
                    width: 110
                },
                { title: i18n.t('static.region.region'), type: 'autocomplete', source: regionOptions, width: 110 },
                { title: i18n.t('static.inventory.dataSource'), type: 'autocomplete', source: dataSourceOptions, width: 140 },
                { title: i18n.t('static.supplyPlan.alternatePlanningUnit'), type: 'autocomplete', source: rcpuOptions, width: 150 },
                {
                    title: i18n.t('static.supplyPlan.inventoryType'),
                    type: 'autocomplete',
                    source: [
                        { id: 1, name: i18n.t('static.inventory.inventory') },
                        { id: 2, name: i18n.t('static.inventoryType.adjustment') }
                    ],
                    width: 110
                },
                { title: `${i18n.t('static.inventoryType.adjustment')} (${i18n.t('static.supplyPlan.quantityCountryProduct')})`, type: 'numeric', mask: '[-]#,##', textEditor: true, disabledMaskOnEdition: true, width: 130 },
                { title: `${i18n.t('static.inventory.inventory')} (${i18n.t('static.supplyPlan.quantityCountryProduct')})`, type: 'numeric', mask: '#,##', textEditor: true, disabledMaskOnEdition: true, decimal: '.', width: 130 },
                { title: i18n.t('static.unit.multiplierFromARUTOPU'), type: 'text', width: 100, readOnly: true },
                { title: `${i18n.t('static.inventoryType.adjustment')} (${i18n.t('static.supplyPlan.quantityQATProduct')})`, type: 'numeric', mask: '[-]#,##', decimal: '.', width: 130, readOnly: true },
                { title: `${i18n.t('static.inventory.inventory')} (${i18n.t('static.supplyPlan.quantityQATProduct')})`, type: 'numeric', mask: '#,##', decimal: '.', width: 130, readOnly: true },
                { title: i18n.t('static.program.notes'), type: 'text', width: 250 },
                { title: i18n.t('static.inventory.active'), type: 'checkbox', width: 80 }
            ],
            pagination: localStorage.getItem("sesRecordCount"),
            paginationOptions: JEXCEL_PAGINATION_OPTION,
            position: 'top',
            search: true,
            columnSorting: true,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: true,
            allowInsertRow: true,
            allowManualInsertRow: false,
            allowExport: false,
            copyCompatibility: true,
            parseFormulas: true,
            filters: true,
            onload: (instance) => this.formatDataEntryJexcel('templateInventoryTableDiv', instance),
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onchange: (instance, cell, x, y, value) => {
                const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'];
                const colIdx = parseInt(x, 10);
                if (colLetters[colIdx]) {
                    instance.setStyle(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "background-color", "transparent");
                    instance.setComments(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "");
                }
                if (colIdx === 0) {
                    instance.setValueFromCoords(4, y, '', true);
                    instance.setValueFromCoords(8, y, '', true);
                    instance.setValueFromCoords(9, y, '', true);
                    instance.setValueFromCoords(10, y, '', true);
                } else if (colIdx === 5) {
                    if (Number(value) === 1) {
                        instance.setValueFromCoords(6, y, '', true);
                        instance.setValueFromCoords(9, y, '', true);
                    } else if (Number(value) === 2) {
                        instance.setValueFromCoords(7, y, '', true);
                        instance.setValueFromCoords(10, y, '', true);
                    }
                } else if (colIdx === 4 || colIdx === 6 || colIdx === 7) {
                    const rcpuId = instance.getValueFromCoords(4, y);
                    const rcpu = this.state.realmCountryPlanningUnitList.find(c => String(c.id) === String(rcpuId));
                    const mult = rcpu && rcpu.multiplier ? rcpu.multiplier : 1;
                    if (colIdx === 4 && rcpu) {
                        instance.setValueFromCoords(8, y, (rcpu.conversionMethod == 1 ? "*" : "/") + rcpu.conversionNumber, true);
                    }
                    const adjQty = parseFloat((instance.getValueFromCoords(6, y) || '0').toString().replace(/,/g, '')) || 0;
                    const actQty = parseFloat((instance.getValueFromCoords(7, y) || '0').toString().replace(/,/g, '')) || 0;
                    if (instance.getValueFromCoords(6, y) !== '') {
                        instance.setValueFromCoords(9, y, Math.round(adjQty * mult), true);
                    }
                    if (instance.getValueFromCoords(7, y) !== '') {
                        instance.setValueFromCoords(10, y, Math.round(actQty * mult), true);
                    }
                }
            }
        };

        const el = jexcel(container, options);
        this.setState({ inventoryEl: el });
    }

    addInventoryRow = () => {
        if (!this.state.inventoryEl) return;
        this.state.inventoryEl.insertRow(['', moment().startOf('month').format('YYYY-MM-DD'), '', '', '', 1, '', '', '', '', '', '', true]);
    }

    buildShipmentJexcel() {
        const container = document.getElementById('templateShipmentTableDiv');
        if (!container) return;

        let existingData = [];
        if (this.state.shipmentEl) {
            try {
                existingData = this.state.shipmentEl.getJson(null, false);
            } catch (e) {
                existingData = [];
            }
            jexcel.destroy(container, true);
        }

        const puOptions = this.getPlanningUnitOptionsForJexcel();
        const rcpuOptions = this.state.realmCountryPlanningUnitList;
        const paOptions = this.state.procurementAgentList;
        const fsOptions = this.state.fundingSourceList;

        const data = existingData && existingData.length > 0
            ? existingData
            : [[
                true,
                '',
                puOptions.length === 1 ? puOptions[0].id : '',
                '',
                moment().format('YYYY-MM-DD'),
                '',
                '',
                false,
                '',
                rcpuOptions.length === 1 ? rcpuOptions[0].id : '',
                '',
                '',
                '',
                false,
                '',
                '',
                '',
                '',
                '',
                true,
                '',
                '',
                '',
                ''
            ]];

        const options = {
            data,
            columnDrag: false,
            columns: [
                { type: 'checkbox', title: i18n.t('static.common.active'), width: 70 },
                { type: 'text', title: i18n.t('static.report.id'), width: 70, readOnly: true },
                { type: 'autocomplete', title: i18n.t('static.supplyPlan.qatProduct'), width: 150, source: puOptions },
                { type: 'autocomplete', title: i18n.t('static.shipmentDataEntry.shipmentStatus'), source: this.state.shipmentStatusList, width: 110 },
                {
                    type: 'calendar',
                    title: i18n.t('static.common.receivedate'),
                    options: {
                        format: JEXCEL_DATE_FORMAT,
                        validRange: [
                            moment(MIN_DATE_RESTRICTION_IN_DATA_ENTRY).startOf('month').format("YYYY-MM-DD"),
                            moment(Date.now()).add(MAX_DATE_RESTRICTION_IN_DATA_ENTRY, 'years').endOf('month').format("YYYY-MM-DD")
                        ]
                    },
                    width: 130
                },
                {
                    type: 'autocomplete',
                    title: i18n.t("static.supplyPlan.shipmentMode"),
                    source: [
                        { id: 1, name: i18n.t('static.supplyPlan.sea') },
                        { id: 2, name: i18n.t('static.supplyPlan.air') },
                        { id: 3, name: i18n.t('static.dataentry.road') }
                    ],
                    width: 100
                },
                { type: 'autocomplete', title: i18n.t('static.procurementagent.procurementagent'), source: paOptions, width: 120 },
                { type: 'checkbox', title: i18n.t('static.shipmentDataEntry.localProcurement'), width: 80 },
                { type: 'text', title: i18n.t('static.shipmentDataentry.procurementAgentOrderNo'), width: 140 },
                { title: i18n.t('static.supplyPlan.alternatePlanningUnit'), type: 'autocomplete', source: rcpuOptions, width: 150 },
                { type: 'numeric', title: i18n.t("static.shipment.shipmentQtyARU"), width: 130, mask: '#,##', decimal: '.', textEditor: true, disabledMaskOnEdition: true },
                { title: i18n.t('static.unit.multiplierFromARUTOPU'), type: 'text', width: 100, readOnly: true },
                { title: i18n.t('static.shipment.shipmentQtyPU'), type: 'numeric', mask: '#,##', decimal: '.', width: 120, readOnly: true },
                { type: 'checkbox', title: i18n.t('static.supplyPlan.emergencyOrder'), width: 100 },
                { type: 'autocomplete', title: i18n.t('static.subfundingsource.fundingsource'), source: fsOptions, width: 110 },
                { type: 'autocomplete', title: i18n.t('static.dashboard.budget'), source: this.state.budgetList, width: 120 },
                { type: 'autocomplete', title: i18n.t('static.dashboard.currency'), source: this.state.currencyList, width: 110 },
                { type: 'numeric', title: i18n.t('static.supplyPlan.pricePerPlanningUnit'), width: 130, mask: '#,##.00', decimal: '.', textEditor: true, disabledMaskOnEdition: true },
                { type: 'numeric', readOnly: true, title: i18n.t('static.shipment.productcost'), width: 130, mask: '#,##.00', decimal: '.' },
                { type: 'checkbox', title: i18n.t('static.dataentry.autogeneratedFreight'), width: 110 },
                { type: 'numeric', title: i18n.t('static.shipment.freightcost'), width: 140, mask: '#,##.00', decimal: '.', textEditor: true, disabledMaskOnEdition: true },
                { type: 'numeric', readOnly: true, title: i18n.t('static.shipment.totalCost'), width: 140, mask: '#,##.00', decimal: '.' },
                { type: 'autocomplete', title: i18n.t('static.datasource.datasource'), source: this.state.dataSourceList, width: 140 },
                { type: 'text', title: i18n.t('static.program.notes'), width: 250 }
            ],
            pagination: localStorage.getItem("sesRecordCount"),
            paginationOptions: JEXCEL_PAGINATION_OPTION,
            position: 'top',
            search: true,
            columnSorting: true,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: true,
            allowInsertRow: true,
            allowManualInsertRow: false,
            allowExport: false,
            copyCompatibility: true,
            parseFormulas: true,
            filters: true,
            onload: (instance) => this.formatDataEntryJexcel('templateShipmentTableDiv', instance),
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onchange: (instance, cell, x, y) => {
                const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X'];
                const colIdx = parseInt(x, 10);
                if (colLetters[colIdx]) {
                    instance.setStyle(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "background-color", "transparent");
                    instance.setComments(`${colLetters[colIdx]}${parseInt(y, 10) + 1}`, "");
                }
                if (colIdx === 2) {
                    instance.setValueFromCoords(9, y, '', true);
                    instance.setValueFromCoords(11, y, '', true);
                    instance.setValueFromCoords(12, y, '', true);
                } else if (colIdx === 5 || colIdx === 9 || colIdx === 10 || colIdx === 17 || colIdx === 19 || colIdx === 20) {
                    const rcpuId = instance.getValueFromCoords(9, y);
                    const rcpu = this.state.realmCountryPlanningUnitList.find(c => String(c.id) === String(rcpuId));
                    const mult = rcpu && rcpu.multiplier ? rcpu.multiplier : 1;
                    if (colIdx === 9 && rcpu) {
                        instance.setValueFromCoords(11, y, (rcpu.conversionMethod == 1 ? "*" : "/") + rcpu.conversionNumber, true);
                    }
                    const aruQty = parseFloat((instance.getValueFromCoords(10, y) || '0').toString().replace(/,/g, '')) || 0;
                    const puQty = Math.round(aruQty * mult);
                    instance.setValueFromCoords(12, y, puQty, true);
                    const price = parseFloat((instance.getValueFromCoords(17, y) || '0').toString().replace(/,/g, '')) || 0;
                    const productCost = +(puQty * price).toFixed(2);
                    instance.setValueFromCoords(18, y, productCost, true);

                    const autoFreight = String(instance.getValueFromCoords(19, y)) === 'true';
                    let freight = parseFloat((instance.getValueFromCoords(20, y) || '0').toString().replace(/,/g, '')) || 0;
                    if (autoFreight && colIdx !== 20) {
                        const modeId = Number(instance.getValueFromCoords(5, y));
                        const { program } = this.state;
                        const perc = modeId === 1
                            ? (parseFloat(program.seaFreightPerc) || 0)
                            : modeId === 2
                                ? (parseFloat(program.airFreightPerc) || 0)
                                : modeId === 3
                                    ? (parseFloat(program.roadFreightPerc) || 0)
                                    : 0;
                        freight = +((productCost * perc) / 100).toFixed(2);
                        instance.setValueFromCoords(20, y, freight, true);
                    }
                    instance.setValueFromCoords(21, y, +(productCost + freight).toFixed(2), true);
                }
            }
        };

        const el = jexcel(container, options);
        this.setState({ shipmentEl: el });
    }

    addShipmentRow = () => {
        if (!this.state.shipmentEl) return;
        this.state.shipmentEl.insertRow([true, '', '', '', moment().format('YYYY-MM-DD'), '', '', false, '', '', '', '', '', false, '', '', '', '', '', true, '', '', '', '']);
    }

    handleSubmit() {
        if (!this.validateProgramDetails()) {
            this.setState({
                currentStep: 1,
                message: i18n.t('static.label.validData'),
                messageColor: 'red'
            });
            return;
        }
        if (this.refs.child && !this.refs.child.checkValidation()) {
            this.setState({
                currentStep: 2,
                message: i18n.t('static.label.validData'),
                messageColor: 'red'
            });
            return;
        }
        if (!this.validateConsumptionJexcel()) {
            this.setState({
                currentStep: 3,
                message: i18n.t('static.label.validData'),
                messageColor: 'red'
            });
            return;
        }
        if (!this.validateInventoryJexcel()) {
            this.setState({
                currentStep: 4,
                message: i18n.t('static.label.validData'),
                messageColor: 'red'
            });
            return;
        }
        if (!this.validateShipmentJexcel()) {
            this.setState({
                currentStep: 5,
                message: i18n.t('static.label.validData'),
                messageColor: 'red'
            });
            return;
        }

        // Submission API intentionally not integrated per requirements
        this.setState({
            message: i18n.t('static.templateProgram.readyForSubmission'),
            messageColor: 'green'
        });
    }

    render() {
        jexcel.setDictionary({
            Show: " ",
            entries: " "
        });
        const {
            program,
            realmList,
            realmCountryList,
            healthAreaList,
            organisationList,
            regionList,
            programManagerList,
            procurementAgentList,
            fundingSourceList,
            errors,
            lang
        } = this.state;

        const realmOptions = realmList.map((item, i) => (
            <option key={i} value={item.realmId}>{getLabelText(item.label, lang)}</option>
        ));
        const countryOptions = realmCountryList.map((item, i) => (
            <option key={i} value={item.id}>{getLabelText(item.label, lang)}</option>
        ));
        const orgOptions = organisationList.map((item, i) => (
            <option key={i} value={item.id}>{getLabelText(item.label, lang)}</option>
        ));
        const managerOptions = programManagerList.map((item, i) => (
            <option key={i} value={item.userId}>{item.username}</option>
        ));
        const generatedPrefix = `${this.state.realmCountryCode}-${this.state.healthAreaCode}-${this.state.organisationCode}`;

        const { currentStep } = this.state;
        const progressPer = ((currentStep - 1) / 4) * 100;
        const stepLabels = [
            i18n.t('static.templateProgram.programDetailsTab'),
            i18n.t('static.dashboard.product'),
            i18n.t('static.consumptionDetailHead.consumptionDetail'),
            i18n.t('static.inventoryDetailHead.inventoryDetail'),
            i18n.t('static.shipmentDetailHead.shipmentDetail')
        ];

        return (
            <div className="animated fadeIn">
                <AuthenticationServiceComponent history={this.props.history} />
                <h5 className={this.state.messageColor}>{this.state.message}</h5>
                <Row>
                    <Col sm={12} md={12} style={{ flexBasis: 'auto' }}>
                        <Card style={{ display: this.state.loading ? "none" : "block" }}>
                            <CardBody>
                                <ProgressBar
                                    percent={progressPer}
                                    filledBackground="linear-gradient(to right, #fefb72, #f0bb31)"
                                    style={{ width: '75%' }}
                                >
                                    {[1, 2, 3, 4, 5].map(stepNum => (
                                        <Step key={stepNum} transition="scale">
                                            {({ accomplished }) => (
                                                <img
                                                    alt={`Step ${stepNum}`}
                                                    style={{ filter: `grayscale(${accomplished ? 0 : 80}%)` }}
                                                    width="30"
                                                    src={`../../../../public/assets/img/numbers/number${stepNum}.png`}
                                                />
                                            )}
                                        </Step>
                                    ))}
                                </ProgressBar>
                                <div className="d-sm-down-none progressbar" style={{ marginLeft: '25px', marginRight: '25px' }}>
                                    <ul>
                                        {stepLabels.map((lbl, idx) => (
                                            <li
                                                key={idx}
                                                style={{
                                                    left: `${idx * 25}%`,
                                                    transform: idx === 0
                                                        ? 'translateX(-15%)'
                                                        : idx === stepLabels.length - 1
                                                            ? 'translateX(-85%)'
                                                            : 'translateX(-50%)',
                                                    whiteSpace: 'nowrap'
                                                }}
                                            >
                                                {lbl}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <br></br>

                                <div style={{ display: currentStep === 1 ? 'block' : 'none' }}>
                                        <Row>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.realm')}<span className="red Reqasterisk">*</span></Label>
                                                <Input
                                                    type="select"
                                                    name="realmId"
                                                    id="realmId"
                                                    bsSize="sm"
                                                    value={program.realm.realmId}
                                                    disabled={AuthenticationService.getRealmId() != -1}
                                                    valid={!errors.realmId && program.realm.realmId !== ''}
                                                    invalid={!!errors.realmId}
                                                    onChange={this.dataChange}
                                                >
                                                    <option value="">{i18n.t('static.common.select')}</option>
                                                    {realmOptions}
                                                </Input>
                                                <FormFeedback className="red">{errors.realmId}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.region.country')}<span className="red Reqasterisk">*</span></Label>
                                                <Input
                                                    type="select"
                                                    name="realmCountryId"
                                                    id="realmCountryId"
                                                    bsSize="sm"
                                                    value={program.realmCountry.realmCountryId}
                                                    valid={!errors.realmCountryId && program.realmCountry.realmCountryId !== ''}
                                                    invalid={!!errors.realmCountryId}
                                                    onChange={this.dataChange}
                                                >
                                                    <option value="">{i18n.t('static.common.select')}</option>
                                                    {countryOptions}
                                                </Input>
                                                <FormFeedback className="red">{errors.realmCountryId}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.healtharea.healtharea')}<span className="red Reqasterisk">*</span></Label>
                                                <Select
                                                    name="healthAreaArray"
                                                    multi={true}
                                                    options={healthAreaList}
                                                    value={this.state.selectedHealthAreas}
                                                    onChange={(val) => this.handleMultiSelectChange('healthAreaArray', val)}
                                                />
                                                {errors.healthAreaArray && <div className="red" style={{ fontSize: '80%' }}>{errors.healthAreaArray}</div>}
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.organisation.organisationheader')}<span className="red Reqasterisk">*</span></Label>
                                                <Input
                                                    type="select"
                                                    name="organisationId"
                                                    id="organisationId"
                                                    bsSize="sm"
                                                    value={program.organisation.id}
                                                    valid={!errors.organisationId && program.organisation.id !== ''}
                                                    invalid={!!errors.organisationId}
                                                    onChange={this.dataChange}
                                                >
                                                    <option value="">{i18n.t('static.common.select')}</option>
                                                    {orgOptions}
                                                </Input>
                                                <FormFeedback className="red">{errors.organisationId}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.region')}<span className="red Reqasterisk">*</span></Label>
                                                <Select
                                                    name="regionArray"
                                                    multi={true}
                                                    options={regionList}
                                                    value={this.state.selectedRegions}
                                                    onChange={(val) => this.handleMultiSelectChange('regionArray', val)}
                                                />
                                                {errors.regionArray && <div className="red" style={{ fontSize: '80%' }}>{errors.regionArray}</div>}
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.programmanager')}<span className="red Reqasterisk">*</span></Label>
                                                <Input
                                                    type="select"
                                                    name="userId"
                                                    id="userId"
                                                    bsSize="sm"
                                                    value={program.programManager.userId}
                                                    valid={!errors.userId && program.programManager.userId !== ''}
                                                    invalid={!!errors.userId}
                                                    onChange={this.dataChange}
                                                >
                                                    <option value="">{i18n.t('static.common.select')}</option>
                                                    {managerOptions}
                                                </Input>
                                                <FormFeedback className="red">{errors.userId}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup style={{ display: 'flex' }} className="col-md-6">
                                                <Col xs="6" className="pl-0">
                                                    <FormGroup>
                                                        <Label>{i18n.t('static.program.programCode')}</Label>
                                                        <Input type="text" bsSize="sm" disabled value={generatedPrefix} />
                                                    </FormGroup>
                                                </Col>
                                                <Col xs="1" style={{ marginTop: '32px' }}>
                                                    <i className="fa fa-minus" aria-hidden="true"></i>
                                                </Col>
                                                <Col xs="5" className="pr-0">
                                                    <FormGroup className="pt-2">
                                                        <Label></Label>
                                                        <Input
                                                            type="text"
                                                            bsSize="sm"
                                                            maxLength={6}
                                                            name="programCode1"
                                                            id="programCode1"
                                                            value={program.programCode}
                                                            onChange={this.dataChange}
                                                        />
                                                    </FormGroup>
                                                </Col>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.program')}<span className="red Reqasterisk">*</span></Label>
                                                <Input
                                                    type="text"
                                                    bsSize="sm"
                                                    name="programName"
                                                    id="programName"
                                                    value={program.label.label_en}
                                                    valid={!errors.programName && program.label.label_en !== ''}
                                                    invalid={!!errors.programName}
                                                    onChange={(e) => { Capitalize(e.target.value); this.dataChange(e); }}
                                                />
                                                <FormFeedback className="red">{errors.programName}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realm.noOfMonthsInPastForBottomDashboard')}</Label>
                                                <Input type="number" bsSize="sm" name="noOfMonthsInPastForBottomDashboard" value={program.noOfMonthsInPastForBottomDashboard} onChange={this.dataChange} />
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realm.noOfMonthsInFutureForBottomDashboard')}</Label>
                                                <Input type="number" bsSize="sm" name="noOfMonthsInFutureForBottomDashboard" value={program.noOfMonthsInFutureForBottomDashboard} onChange={this.dataChange} />
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.procurementagent.procurementagent')}<span className="red Reqasterisk">*</span></Label>
                                                <Select
                                                    name="procurementAgents"
                                                    multi={true}
                                                    options={procurementAgentList}
                                                    value={this.state.selectedProcurementAgents}
                                                    onChange={(val) => this.handleMultiSelectChange('procurementAgents', val)}
                                                />
                                                {errors.procurementAgents && <div className="red" style={{ fontSize: '80%' }}>{errors.procurementAgents}</div>}
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.budget.fundingsource')}<span className="red Reqasterisk">*</span></Label>
                                                <Select
                                                    name="fundingSources"
                                                    multi={true}
                                                    options={fundingSourceList}
                                                    value={this.state.selectedFundingSources}
                                                    onChange={(val) => this.handleMultiSelectChange('fundingSources', val)}
                                                />
                                                {errors.fundingSources && <div className="red" style={{ fontSize: '80%' }}>{errors.fundingSources}</div>}
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.airfreightperc')} (%)<span className="red">*</span></Label>
                                                <Input type="number" bsSize="sm" name="airFreightPerc" value={program.airFreightPerc} invalid={!!errors.airFreightPerc} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.airFreightPerc}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.seafreightperc')} (%)<span className="red">*</span></Label>
                                                <Input type="number" bsSize="sm" name="seaFreightPerc" value={program.seaFreightPerc} invalid={!!errors.seaFreightPerc} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.seaFreightPerc}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.roadfreightperc')} (%)<span className="red">*</span></Label>
                                                <Input type="number" bsSize="sm" name="roadFreightPerc" value={program.roadFreightPerc} invalid={!!errors.roadFreightPerc} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.roadFreightPerc}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.planleadtime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="plannedToSubmittedLeadTime" value={program.plannedToSubmittedLeadTime} invalid={!!errors.plannedToSubmittedLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.plannedToSubmittedLeadTime}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.submittoapproveleadtime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="submittedToApprovedLeadTime" value={program.submittedToApprovedLeadTime} invalid={!!errors.submittedToApprovedLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.submittedToApprovedLeadTime}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.program.approvetoshipleadtime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="approvedToShippedLeadTime" value={program.approvedToShippedLeadTime} invalid={!!errors.approvedToShippedLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.approvedToShippedLeadTime}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realmcountry.shippedToArrivedAirLeadTime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="shippedToArrivedByAirLeadTime" value={program.shippedToArrivedByAirLeadTime} invalid={!!errors.shippedToArrivedByAirLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.shippedToArrivedByAirLeadTime}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realmcountry.shippedToArrivedSeaLeadTime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="shippedToArrivedBySeaLeadTime" value={program.shippedToArrivedBySeaLeadTime} invalid={!!errors.shippedToArrivedBySeaLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.shippedToArrivedBySeaLeadTime}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realmcountry.shippedToArrivedRoadLeadTime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="shippedToArrivedByRoadLeadTime" value={program.shippedToArrivedByRoadLeadTime} invalid={!!errors.shippedToArrivedByRoadLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.shippedToArrivedByRoadLeadTime}</FormFeedback>
                                            </FormGroup>
                                            <FormGroup className="col-md-6">
                                                <Label>{i18n.t('static.realmcountry.arrivedToDeliveredLeadTime')}<span className="red Reqasterisk">*</span></Label>
                                                <Input type="number" bsSize="sm" name="arrivedToDeliveredLeadTime" value={program.arrivedToDeliveredLeadTime} invalid={!!errors.arrivedToDeliveredLeadTime} onChange={this.dataChange} />
                                                <FormFeedback className="red">{errors.arrivedToDeliveredLeadTime}</FormFeedback>
                                            </FormGroup>

                                            <FormGroup className="col-md-12">
                                                <Label>{i18n.t('static.program.notes')}</Label>
                                                <Input type="textarea" bsSize="sm" name="programNotes" id="programNotes" value={program.programNotes} onChange={this.dataChange} />
                                            </FormGroup>
                                        </Row>
                                        <div className="d-flex justify-content-end mt-3 pt-2">
                                            <Button color="info" size="md" type="button" onClick={() => { if (this.validateProgramDetails()) { this.goToStep(2); } }}>
                                                {i18n.t('static.common.next')} <i className="fa fa-angle-double-right"></i>
                                            </Button>
                                        </div>
                                </div>

                                <div style={{ display: currentStep === 2 ? 'block' : 'none' }}>
                                        <MapPlanningUnits
                                            ref="child"
                                            history={this.props.history}
                                            message={i18n.t(this.state.message)}
                                            removeMessageText={this.removeMessageText}
                                            items={this.state}
                                        />
                                        <div className="d-flex justify-content-between mt-3 pt-2">
                                            <Button color="info" size="md" className="px-4" type="button" onClick={() => this.goToStep(1)}>
                                                <i className="fa fa-angle-double-left"></i> {i18n.t('static.common.back')}
                                            </Button>
                                            <div>
                                                <Button color="info" size="md" className="mr-2" type="button" onClick={() => this.refs.child && this.refs.child.addRow()}>
                                                    <i className="fa fa-plus"></i> {i18n.t('static.common.addRow')}
                                                </Button>
                                                <Button color="info" size="md" type="button" onClick={() => { if (!this.refs.child || this.refs.child.checkValidation()) { this.goToStep(3); } else { this.setState({ message: i18n.t('static.label.validData'), messageColor: 'red' }); } }}>
                                                    {i18n.t('static.common.next')} <i className="fa fa-angle-double-right"></i>
                                                </Button>
                                            </div>
                                        </div>
                                </div>

                                <div style={{ display: currentStep === 3 ? 'block' : 'none' }}>
                                        <div className="consumptionDataEntryTable">
                                            <div id="templateConsumptionTableDiv"></div>
                                        </div>
                                        <div className="d-flex justify-content-between mt-3 pt-2">
                                            <Button color="info" size="md" className="px-4" type="button" onClick={() => this.goToStep(2)}>
                                                <i className="fa fa-angle-double-left"></i> {i18n.t('static.common.back')}
                                            </Button>
                                            <div>
                                                <Button color="info" size="md" className="mr-2" type="button" onClick={this.addConsumptionRow}>
                                                    <i className="fa fa-plus"></i> {i18n.t('static.common.addRow')}
                                                </Button>
                                                <Button color="info" size="md" type="button" onClick={() => { if (this.validateConsumptionJexcel()) { this.goToStep(4); } else { this.setState({ message: i18n.t('static.label.validData'), messageColor: 'red' }); } }}>
                                                    {i18n.t('static.common.next')} <i className="fa fa-angle-double-right"></i>
                                                </Button>
                                            </div>
                                        </div>
                                </div>

                                <div style={{ display: currentStep === 4 ? 'block' : 'none' }}>
                                        <div className="consumptionDataEntryTable">
                                            <div id="templateInventoryTableDiv"></div>
                                        </div>
                                        <div className="d-flex justify-content-between mt-3 pt-2">
                                            <Button color="info" size="md" className="px-4" type="button" onClick={() => this.goToStep(3)}>
                                                <i className="fa fa-angle-double-left"></i> {i18n.t('static.common.back')}
                                            </Button>
                                            <div>
                                                <Button color="info" size="md" className="mr-2" type="button" onClick={this.addInventoryRow}>
                                                    <i className="fa fa-plus"></i> {i18n.t('static.common.addRow')}
                                                </Button>
                                                <Button color="info" size="md" type="button" onClick={() => { if (this.validateInventoryJexcel()) { this.goToStep(5); } else { this.setState({ message: i18n.t('static.label.validData'), messageColor: 'red' }); } }}>
                                                    {i18n.t('static.common.next')} <i className="fa fa-angle-double-right"></i>
                                                </Button>
                                            </div>
                                        </div>
                                </div>

                                <div style={{ display: currentStep === 5 ? 'block' : 'none' }}>
                                        <div className="consumptionDataEntryTable">
                                            <div id="templateShipmentTableDiv"></div>
                                        </div>
                                        <div className="d-flex justify-content-between mt-3 pt-2">
                                            <Button color="info" size="md" className="px-4" type="button" onClick={() => this.goToStep(4)}>
                                                <i className="fa fa-angle-double-left"></i> {i18n.t('static.common.back')}
                                            </Button>
                                            <div>
                                                <Button color="info" size="md" className="mr-2" type="button" onClick={this.addShipmentRow}>
                                                    <i className="fa fa-plus"></i> {i18n.t('static.common.addRow')}
                                                </Button>
                                                <Button color="success" size="md" type="button" onClick={this.handleSubmit}>
                                                    <i className="fa fa-check"></i> {i18n.t('static.common.submit')}
                                                </Button>
                                            </div>
                                        </div>
                                </div>
                            </CardBody>
                        </Card>
                        <div style={{ display: this.state.loading ? "block" : "none" }}>
                            <div className="d-flex align-items-center justify-content-center" style={{ height: "500px" }}>
                                <div className="align-items-center">
                                    <div><h4><strong>{i18n.t('static.loading.loading')}</strong></h4></div>
                                    <div className="spinner-border blue ml-4" role="status"></div>
                                </div>
                            </div>
                        </div>
                    </Col>
                </Row>
            </div>
        );
    }
}
