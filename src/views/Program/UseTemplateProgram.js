import jexcel from 'jspreadsheet';
import React, { Component } from 'react';
import Select from 'react-select';
import 'react-select/dist/react-select.min.css';
import { ProgressBar, Step } from "react-step-progress-bar";
import "../../../node_modules/jspreadsheet/dist/jspreadsheet.css";
import "../../../node_modules/jsuites/dist/jsuites.css";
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
    Row,
    Table
} from 'reactstrap';
import { onOpenFilter } from "../../CommonComponent/JExcelCommonFunctions.js";
import getLabelText from '../../CommonComponent/getLabelText';
import { JEXCEL_PRO_KEY } from '../../Constants';
import BudgetService from '../../api/BudgetService';
import DropdownService from '../../api/DropdownService';
import ProgramService from '../../api/ProgramService';
import i18n from '../../i18n';
import AuthenticationService from '../Common/AuthenticationService.js';
import AuthenticationServiceComponent from '../Common/AuthenticationServiceComponent';

/**
 * Safely extracts localized label text without throwing on missing label objects.
 */
function safeLabel(labelObj, lang) {
    if (!labelObj) return '';
    return getLabelText(labelObj, lang) || labelObj.label_en || '';
}

/**
 * Component for using a Template Program to create new Supply Plan (SP) Program copies.
 * 4-step wizard with Source (non-editable) vs Target (editable, defaulted to Source) mapping:
 *  Page 1: Country, Technical Area, Target Organisations (1 copy per org), auto-generated Program Name & Code, Expiry Date, uniqueness validation.
 *  Page 2: Select Template PUs, map Target PUs, define Offset Months per PU.
 *  Page 3: Replacement Funding Source and Budgets per selected PU.
 *  Page 4: Replacement Procurement Agents.
 */
export default class UseTemplateProgram extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: true,
            currentStep: 1,
            lang: localStorage.getItem('lang') || 'en',
            message: '',
            messageColor: 'red',
            errors: {},

            templateList: [],
            selectedTemplateId: this.props.match && this.props.match.params.templateId ? this.props.match.params.templateId : '',
            existingPrograms: [],
            countryList: [],
            healthAreaList: [],
            organisationList: [],
            allPlanningUnits: [],
            fundingSourceList: [],
            budgetList: [],
            procurementAgentList: [],

            // Source (non-editable, populated from template)
            sourceCountry: { id: '', label: '', code: '' },
            sourceHealthAreaLabel: '',
            sourceOrganisation: { id: '', label: '', code: '' },
            sourceProcurementAgents: [],

            // Page 1 Targets
            targetCountryId: '',
            targetHealthAreas: [],
            targetOrganisations: [],
            generatedPrograms: [],
            expiryDate: '',

            // Page 2 & 3 PU mappings
            puMappings: [],

            // Page 4 Procurement Agents
            targetProcurementAgents: [],
            generatedProgramsEl: null,
            puMappingsEl: null,
            fundingBudgetEl: null
        };

        this.handleTemplateChange = this.handleTemplateChange.bind(this);
        this.handleTargetCountryChange = this.handleTargetCountryChange.bind(this);
        this.handleTargetHealthAreaChange = this.handleTargetHealthAreaChange.bind(this);
        this.handleTargetOrganisationsChange = this.handleTargetOrganisationsChange.bind(this);
        this.nextStep = this.nextStep.bind(this);
        this.prevStep = this.prevStep.bind(this);
        this.handleSubmit = this.handleSubmit.bind(this);
    }

    componentDidMount() {
        const realmId = AuthenticationService.getRealmId();
        const safeCall = (promise) => promise.catch(() => ({ status: 0, data: [] }));

        Promise.all([
            safeCall(ProgramService.getTemplateProgramList()),
            safeCall(DropdownService.getRealmCountryDropdownList(realmId)),
            safeCall(DropdownService.getHealthAreaDropdownList(realmId)),
            safeCall(DropdownService.getOrganisationDropdownList(realmId)),
            safeCall(DropdownService.getPlanningUnitDropDownList()),
            safeCall(DropdownService.getFundingSourceDropdownList()),
            safeCall(BudgetService.getBudgetList()),
            safeCall(DropdownService.getProcurementAgentDropdownList()),
            safeCall(DropdownService.getAllProgramListByRealmId(realmId))
        ]).then(([
            templatesRes,
            countriesRes,
            healthAreasRes,
            orgsRes,
            pusRes,
            fsRes,
            budgetsRes,
            paRes,
            existingProgramsRes
        ]) => {
            const templateList = templatesRes.status == 200 ? (templatesRes.data || []).filter(t => t.active) : [];
            const countryList = countriesRes.status == 200 ? (countriesRes.data || []) : [];
            const healthAreaList = healthAreasRes.status == 200 ? (healthAreasRes.data || []) : [];
            const organisationList = orgsRes.status == 200 ? (orgsRes.data || []) : [];
            const allPlanningUnits = pusRes.status == 200 ? (pusRes.data || []) : [];
            const fundingSourceList = fsRes.status == 200 ? (fsRes.data || []) : [];
            const budgetList = budgetsRes.status == 200 ? (budgetsRes.data || []) : [];
            const procurementAgentList = paRes.status == 200 ? (paRes.data || []) : [];
            const existingPrograms = existingProgramsRes.status == 200 ? (existingProgramsRes.data || []) : [];

            this.setState({
                templateList,
                countryList,
                healthAreaList,
                organisationList,
                allPlanningUnits,
                fundingSourceList,
                budgetList,
                procurementAgentList,
                existingPrograms,
                loading: false
            }, () => {
                if (this.state.selectedTemplateId) {
                    this.applyTemplateSelection(this.state.selectedTemplateId);
                }
            });
        });
    }

    handleTemplateChange(e) {
        const templateId = e.target.value;
        this.setState({ selectedTemplateId: templateId, message: '', errors: {} }, () => {
            if (templateId) {
                this.applyTemplateSelection(templateId);
            }
        });
    }

    applyTemplateSelection(templateId) {
        const tpl = this.state.templateList.find(t => String(t.program.id) === String(templateId));
        if (!tpl) return;

        const { lang, countryList, healthAreaList, organisationList } = this.state;

        this.setState({ loading: true, message: '' });
        ProgramService.getProgramTemplateData(templateId)
            .then((response) => {
                const programData = response.status == 200 ? (response.data || {}) : {};

                const srcCountryId = tpl.realmCountry ? tpl.realmCountry.id : (programData.realmCountry ? programData.realmCountry.realmCountryId : '');
                const countryObj = countryList.find(c => String(c.id) === String(srcCountryId)) || tpl.realmCountry;
                const sourceCountry = {
                    id: srcCountryId,
                    label: safeLabel(countryObj && countryObj.label, lang),
                    code: countryObj && countryObj.code ? countryObj.code : ''
                };

                const rawHaList = Array.isArray(programData.healthAreaList) && programData.healthAreaList.length > 0
                    ? programData.healthAreaList
                    : (Array.isArray(tpl.healthAreas) ? tpl.healthAreas : (tpl.healthAreas ? [tpl.healthAreas] : []));
                const defaultTargetHealthAreas = rawHaList.map(ha => {
                    const haObj = healthAreaList.find(h => String(h.id) === String(ha.id)) || ha;
                    return {
                        value: ha.id,
                        label: safeLabel(haObj && haObj.label, lang),
                        code: haObj && haObj.code ? haObj.code : ''
                    };
                });
                const sourceHealthAreaLabel = defaultTargetHealthAreas.map(h => h.label).join(', ');

                const tplOrg = programData.organisation || tpl.organisation;
                const srcOrgId = tplOrg ? tplOrg.id : '';
                const orgObj = organisationList.find(o => String(o.id) === String(srcOrgId)) || tplOrg;
                const sourceOrganisation = {
                    id: srcOrgId,
                    label: safeLabel(orgObj && orgObj.label, lang),
                    code: orgObj && orgObj.code ? orgObj.code : ''
                };

                const defaultTargetOrgs = srcOrgId
                    ? [{ value: srcOrgId, label: sourceOrganisation.label, code: sourceOrganisation.code }]
                    : [];

                const shipmentMetaByPuId = new Map();
                const paMap = new Map();
                (programData.shipmentList || []).forEach(s => {
                    if (s.planningUnit && s.planningUnit.id != null) {
                        const key = String(s.planningUnit.id);
                        const existing = shipmentMetaByPuId.get(key) || {};
                        if (!existing.fundingSource && s.fundingSource && s.fundingSource.id) {
                            existing.fundingSource = s.fundingSource;
                        }
                        if (!existing.budget && s.budget && s.budget.id) {
                            existing.budget = s.budget;
                        }
                        shipmentMetaByPuId.set(key, existing);
                    }
                    if (s.procurementAgent && s.procurementAgent.id && !paMap.has(String(s.procurementAgent.id))) {
                        paMap.set(String(s.procurementAgent.id), s.procurementAgent);
                    }
                });

                const puMappings = (programData.planningUnitList || []).map(pu => {
                    const meta = shipmentMetaByPuId.get(String(pu.id)) || {};
                    const fs = meta.fundingSource;
                    const budget = meta.budget;
                    return {
                        selected: true,
                        sourcePuId: pu.id,
                        sourcePuLabel: safeLabel(pu.label, lang),
                        targetPuName: safeLabel(pu.label, lang),
                        offsetMonths: 0,
                        sourceFundingSourceId: fs ? fs.id : '',
                        sourceFundingSourceLabel: fs ? safeLabel(fs.label, lang) : '',
                        targetFundingSourceId: fs ? fs.id : '',
                        sourceBudgetId: budget ? budget.id : '',
                        sourceBudgetLabel: budget ? safeLabel(budget.label, lang) : '',
                        targetBudgetId: budget ? budget.id : ''
                    };
                });

                const rawPaList = Array.isArray(programData.procurementAgentList) && programData.procurementAgentList.length > 0
                    ? programData.procurementAgentList
                    : Array.from(paMap.values());
                const paOptions = rawPaList.map(pa => ({
                    value: pa.id,
                    label: safeLabel(pa.label, lang)
                }));

                this.setState({
                    loading: false,
                    sourceCountry,
                    sourceHealthAreaLabel,
                    sourceOrganisation,
                    targetCountryId: srcCountryId,
                    targetHealthAreas: defaultTargetHealthAreas,
                    targetOrganisations: defaultTargetOrgs,
                    puMappings,
                    sourceProcurementAgents: paOptions,
                    targetProcurementAgents: paOptions
                }, () => {
                    this.regenerateProgramCopies();
                });
            })
            .catch((error) => {
                this.setState({
                    loading: false,
                    message: error.response && error.response.data && error.response.data.messageCode
                        ? error.response.data.messageCode
                        : 'static.unkownError',
                    messageColor: 'red'
                });
            });
    }

    handleTargetCountryChange(e) {
        const targetCountryId = e.target.value;
        this.setState({ targetCountryId }, () => {
            this.regenerateProgramCopies();
        });
    }

    handleTargetHealthAreaChange(selectedOptions) {
        this.setState({ targetHealthAreas: selectedOptions || [] }, () => {
            this.regenerateProgramCopies();
        });
    }

    handleTargetOrganisationsChange(selectedOptions) {
        this.setState({ targetOrganisations: selectedOptions || [] }, () => {
            this.regenerateProgramCopies();
        });
    }

    isProgramCodeUnique(code, allGeneratedCodes, currentIdx) {
        if (!code || !code.trim()) return false;
        const upper = code.trim().toUpperCase();
        const existsInMaster = this.state.existingPrograms.some(
            p => p.code && p.code.toUpperCase() === upper
        );
        const duplicateInBatch = allGeneratedCodes.some(
            (c, idx) => idx !== currentIdx && c.trim().toUpperCase() === upper
        );
        return !existsInMaster && !duplicateInBatch;
    }

    regenerateProgramCopies() {
        const {
            targetCountryId,
            targetHealthAreas,
            targetOrganisations,
            countryList,
            lang
        } = this.state;

        const countryObj = countryList.find(c => String(c.id) === String(targetCountryId));

        const countryName = countryObj ? safeLabel(countryObj.label, lang) : '';
        const countryCode = countryObj && countryObj.code ? countryObj.code : countryName.substring(0, 3).toUpperCase();
        const haName = (targetHealthAreas || []).map(h => h.label).join(' / ');
        const haCode = (targetHealthAreas || []).map(h => h.code ? h.code : (h.label || '').substring(0, 3).toUpperCase()).filter(Boolean).join('');

        const drafts = (targetOrganisations || []).map(org => {
            const orgCode = org.code ? org.code : (org.label || '').substring(0, 3).toUpperCase();
            const programCode = [countryCode, haCode, orgCode].filter(Boolean).join('-').toUpperCase();
            const programName = [countryName, haName, org.label].filter(Boolean).join(' - ');
            return {
                orgId: org.value,
                orgLabel: org.label,
                orgCode,
                programName,
                programCode
            };
        });

        const codes = drafts.map(d => d.programCode);
        const generatedPrograms = drafts.map((d, idx) => ({
            ...d,
            isUnique: this.isProgramCodeUnique(d.programCode, codes, idx)
        }));

        this.setState({ generatedPrograms }, () => {
            this.buildGeneratedProgramsJexcel();
        });
    }

    buildGeneratedProgramsJexcel() {
        const container = document.getElementById('generatedProgramsTableDiv');
        if (!container) return;

        if (this.state.generatedProgramsEl) {
            jexcel.destroy(container, true);
        }

        const { generatedPrograms } = this.state;
        if (!generatedPrograms || generatedPrograms.length === 0) {
            this.setState({ generatedProgramsEl: null });
            return;
        }

        const data = generatedPrograms.map(gp => [
            gp.orgLabel,
            gp.programName,
            gp.programCode,
            gp.isUnique ? i18n.t('static.templateProgram.unique') : i18n.t('static.templateProgram.duplicate')
        ]);

        const options = {
            data,
            columnDrag: false,
            columns: [
                { title: i18n.t('static.program.organisation'), type: 'text', readOnly: true, width: 220 },
                { title: i18n.t('static.program.program'), type: 'text', width: 320 },
                { title: i18n.t('static.program.programCode'), type: 'text', width: 180 },
                { title: i18n.t('static.templateProgram.uniquenessStatus'), type: 'text', readOnly: true, width: 120 }
            ],
            pagination: false,
            search: false,
            columnSorting: false,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: false,
            allowInsertRow: false,
            allowManualInsertRow: false,
            allowExport: false,
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onload: (instance) => {
                const ws = instance.worksheets[0];
                ws.hideIndex(0);
                generatedPrograms.forEach((gp, y) => {
                    if (!gp.isUnique) {
                        ws.setStyle(`C${y + 1}`, "background-color", "yellow");
                        ws.setComments(`C${y + 1}`, i18n.t('static.templateProgram.duplicate'));
                    }
                });
            },
            onchange: (instance, cell, x, y, value) => {
                const colIdx = parseInt(x, 10);
                const rowIdx = parseInt(y, 10);
                if (colIdx === 1) {
                    this.handleGeneratedProgramFieldChange(rowIdx, 'programName', value);
                } else if (colIdx === 2) {
                    const upperVal = (value || '').toUpperCase();
                    if (upperVal !== value) {
                        instance.setValueFromCoords(2, rowIdx, upperVal, true);
                    }
                    this.handleGeneratedProgramFieldChange(rowIdx, 'programCode', upperVal);
                }
            }
        };

        const el = jexcel(container, options);
        this.setState({ generatedProgramsEl: el });
    }

    buildPuMappingsJexcel() {
        const container = document.getElementById('puMappingsTableDiv');
        if (!container) return;

        if (this.state.puMappingsEl) {
            jexcel.destroy(container, true);
        }

        const { puMappings } = this.state;
        const data = puMappings.map(row => [
            row.selected,
            row.sourcePuLabel,
            row.targetPuName,
            row.offsetMonths
        ]);

        const options = {
            data,
            columnDrag: false,
            columns: [
                { title: i18n.t('static.common.select'), type: 'checkbox', width: 70 },
                { title: i18n.t('static.templateProgram.sourcePlanningUnit'), type: 'text', readOnly: true, width: 320 },
                { title: i18n.t('static.templateProgram.targetPlanningUnit'), type: 'text', width: 320 },
                { title: i18n.t('static.templateProgram.offsetMonths'), type: 'numeric', mask: '[-]#,##', textEditor: true, disabledMaskOnEdition: true, width: 150 }
            ],
            pagination: false,
            search: false,
            columnSorting: false,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: false,
            allowInsertRow: false,
            allowManualInsertRow: false,
            allowExport: false,
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onload: (instance) => {
                instance.worksheets[0].hideIndex(0);
            },
            onchange: (instance, cell, x, y, value) => {
                const colIdx = parseInt(x, 10);
                const rowIdx = parseInt(y, 10);
                const updated = [...this.state.puMappings];
                if (!updated[rowIdx]) return;
                if (colIdx === 0) {
                    updated[rowIdx].selected = value === true || value === 'true';
                } else if (colIdx === 2) {
                    updated[rowIdx].targetPuName = value;
                    instance.setStyle(`C${rowIdx + 1}`, "background-color", "transparent");
                    instance.setComments(`C${rowIdx + 1}`, "");
                } else if (colIdx === 3) {
                    updated[rowIdx].offsetMonths = value;
                }
                this.setState({ puMappings: updated });
            }
        };

        const el = jexcel(container, options);
        this.setState({ puMappingsEl: el });
    }

    buildFundingBudgetJexcel() {
        const container = document.getElementById('fundingBudgetTableDiv');
        if (!container) return;

        if (this.state.fundingBudgetEl) {
            jexcel.destroy(container, true);
        }

        const { puMappings, fundingSourceList, budgetList, lang } = this.state;
        const selectedRows = puMappings
            .map((item, idx) => ({ ...item, originalIndex: idx }))
            .filter(item => item.selected);

        const fsOptions = fundingSourceList.map(fs => ({
            id: fs.id,
            name: safeLabel(fs.label, lang)
        }));
        const budgetOptions = budgetList.map(b => ({
            id: b.budgetId !== undefined ? b.budgetId : b.id,
            name: safeLabel(b.label, lang)
        }));

        const data = selectedRows.map(row => [
            row.sourceFundingSourceLabel,
            row.targetFundingSourceId,
            row.sourceBudgetLabel,
            row.targetBudgetId,
            row.originalIndex
        ]);

        const options = {
            data,
            columnDrag: false,
            columns: [
                { title: i18n.t('static.templateProgram.sourceFundingSource'), type: 'text', readOnly: true, width: 220 },
                { title: i18n.t('static.templateProgram.targetFundingSource'), type: 'autocomplete', source: fsOptions, width: 240 },
                { title: i18n.t('static.templateProgram.sourceBudget'), type: 'text', readOnly: true, width: 220 },
                { title: i18n.t('static.templateProgram.targetBudget'), type: 'autocomplete', source: budgetOptions, width: 240 },
                { type: 'hidden' }
            ],
            pagination: false,
            search: false,
            columnSorting: false,
            wordWrap: true,
            allowInsertColumn: false,
            allowManualInsertColumn: false,
            allowDeleteRow: false,
            allowInsertRow: false,
            allowManualInsertRow: false,
            allowExport: false,
            license: JEXCEL_PRO_KEY,
            onopenfilter: onOpenFilter,
            allowRenameColumn: false,
            onload: (instance) => {
                instance.worksheets[0].hideIndex(0);
            },
            onchange: (instance, cell, x, y, value) => {
                const colIdx = parseInt(x, 10);
                const rowIdx = parseInt(y, 10);
                const originalIndex = parseInt(instance.getValueFromCoords(4, rowIdx), 10);
                const updated = [...this.state.puMappings];
                if (!updated[originalIndex]) return;
                if (colIdx === 1) {
                    updated[originalIndex].targetFundingSourceId = value;
                    instance.setStyle(`B${rowIdx + 1}`, "background-color", "transparent");
                    instance.setComments(`B${rowIdx + 1}`, "");
                } else if (colIdx === 3) {
                    updated[originalIndex].targetBudgetId = value;
                    instance.setStyle(`D${rowIdx + 1}`, "background-color", "transparent");
                    instance.setComments(`D${rowIdx + 1}`, "");
                }
                this.setState({ puMappings: updated });
            }
        };

        const el = jexcel(container, options);
        this.setState({ fundingBudgetEl: el });
    }

    handleGeneratedProgramFieldChange(index, field, value) {
        const updated = [...this.state.generatedPrograms];
        updated[index][field] = field === 'programCode' ? value.toUpperCase() : value;
        const codes = updated.map(d => d.programCode);
        updated.forEach((d, idx) => {
            d.isUnique = this.isProgramCodeUnique(d.programCode, codes, idx);
        });
        this.setState({ generatedPrograms: updated }, () => {
            const el = this.state.generatedProgramsEl;
            if (el) {
                updated.forEach((gp, y) => {
                    el.setValueFromCoords(3, y, gp.isUnique ? i18n.t('static.templateProgram.unique') : i18n.t('static.templateProgram.duplicate'), true);
                    if (!gp.isUnique) {
                        el.setStyle(`C${y + 1}`, "background-color", "yellow");
                        el.setComments(`C${y + 1}`, i18n.t('static.templateProgram.duplicate'));
                    } else {
                        el.setStyle(`C${y + 1}`, "background-color", "transparent");
                        el.setComments(`C${y + 1}`, "");
                    }
                });
            }
        });
    }

    handlePuMappingChange(index, field, value) {
        const updated = [...this.state.puMappings];
        updated[index][field] = value;
        this.setState({ puMappings: updated });
    }

    validateCurrentStep() {
        const { currentStep, selectedTemplateId, targetCountryId, targetHealthAreas, targetOrganisations, generatedPrograms, expiryDate, puMappings, targetProcurementAgents } = this.state;
        const errors = {};

        if (!selectedTemplateId) {
            errors.selectedTemplateId = i18n.t('static.templateProgram.selectTemplateRequired');
        }

        if (currentStep === 1) {
            if (!targetCountryId) errors.targetCountryId = i18n.t('static.program.validcountrytext');
            if (!targetHealthAreas || targetHealthAreas.length === 0) errors.targetHealthAreas = i18n.t('static.program.validhealthareatext');
            if (!targetOrganisations || targetOrganisations.length === 0) errors.targetOrganisations = i18n.t('static.program.validorganisationtext');
            if (!expiryDate) errors.expiryDate = i18n.t('static.templateProgram.expiryDateRequired');
            if (generatedPrograms.some(p => !p.isUnique)) {
                errors.programCode = i18n.t('static.templateProgram.programCodeNotUnique');
            }
        } else if (currentStep === 2) {
            const selectedPus = puMappings.filter(p => p.selected);
            if (selectedPus.length === 0) {
                errors.puMappings = i18n.t('static.templateProgram.selectAtLeastOnePu');
            } else {
                let missingTargetPu = false;
                puMappings.forEach((p, y) => {
                    if (p.selected && (!p.targetPuName || !p.targetPuName.trim())) {
                        missingTargetPu = true;
                        if (this.state.puMappingsEl) {
                            this.state.puMappingsEl.setStyle(`C${y + 1}`, "background-color", "yellow");
                            this.state.puMappingsEl.setComments(`C${y + 1}`, i18n.t('static.label.fieldRequired'));
                        }
                    }
                });
                if (missingTargetPu) {
                    errors.puMappings = i18n.t('static.templateProgram.selectTargetPuForAll');
                }
            }
        } else if (currentStep === 3) {
            const selectedPus = puMappings.filter(p => p.selected);
            let missingFsOrBudget = false;
            selectedPus.forEach((p, y) => {
                if (!p.targetFundingSourceId) {
                    missingFsOrBudget = true;
                    if (this.state.fundingBudgetEl) {
                        this.state.fundingBudgetEl.setStyle(`B${y + 1}`, "background-color", "yellow");
                        this.state.fundingBudgetEl.setComments(`B${y + 1}`, i18n.t('static.label.fieldRequired'));
                    }
                }
                if (!p.targetBudgetId) {
                    missingFsOrBudget = true;
                    if (this.state.fundingBudgetEl) {
                        this.state.fundingBudgetEl.setStyle(`D${y + 1}`, "background-color", "yellow");
                        this.state.fundingBudgetEl.setComments(`D${y + 1}`, i18n.t('static.label.fieldRequired'));
                    }
                }
            });
            if (missingFsOrBudget) {
                errors.fundingAndBudget = i18n.t('static.templateProgram.selectFundingAndBudgetForAll');
            }
        } else if (currentStep === 4) {
            if (!targetProcurementAgents || targetProcurementAgents.length === 0) {
                errors.targetProcurementAgents = i18n.t('static.templateProgram.selectProcurementAgentRequired');
            }
        }

        this.setState({ errors });
        return Object.keys(errors).length === 0;
    }

    nextStep() {
        if (!this.validateCurrentStep()) return;
        this.setState(prev => ({
            currentStep: Math.min(4, prev.currentStep + 1),
            message: ''
        }), () => {
            if (this.state.currentStep === 2) {
                setTimeout(() => this.buildPuMappingsJexcel(), 50);
            } else if (this.state.currentStep === 3) {
                setTimeout(() => this.buildFundingBudgetJexcel(), 50);
            }
        });
    }

    prevStep() {
        this.setState(prev => ({
            currentStep: Math.max(1, prev.currentStep - 1),
            message: '',
            errors: {}
        }), () => {
            if (this.state.currentStep === 1) {
                setTimeout(() => this.buildGeneratedProgramsJexcel(), 50);
            } else if (this.state.currentStep === 2) {
                setTimeout(() => this.buildPuMappingsJexcel(), 50);
            } else if (this.state.currentStep === 3) {
                setTimeout(() => this.buildFundingBudgetJexcel(), 50);
            }
        });
    }

    handleSubmit() {
        if (!this.validateCurrentStep()) return;
        // Submission API intentionally not integrated per requirements
        this.setState({
            message: i18n.t('static.templateProgram.readyToCreatePrograms', { count: this.state.generatedPrograms.length }),
            messageColor: 'green'
        });
    }

    render() {
        const {
            currentStep,
            lang,
            templateList,
            selectedTemplateId,
            countryList,
            healthAreaList,
            organisationList,
            allPlanningUnits,
            fundingSourceList,
            budgetList,
            procurementAgentList,
            sourceCountry,
            sourceHealthAreaLabel,
            sourceOrganisation,
            sourceProcurementAgents,
            targetCountryId,
            targetHealthAreas,
            targetOrganisations,
            generatedPrograms,
            expiryDate,
            puMappings,
            targetProcurementAgents,
            errors
        } = this.state;

        const progressPer = ((currentStep - 1) / 3) * 100;

        const healthAreaSelectOptions = healthAreaList.map(h => ({
            value: h.id,
            label: safeLabel(h.label, lang),
            code: h.code
        }));

        const orgSelectOptions = organisationList.map(o => ({
            value: o.id,
            label: safeLabel(o.label, lang),
            code: o.code
        }));

        const paSelectOptions = procurementAgentList.map(p => ({
            value: p.id,
            label: safeLabel(p.label, lang)
        }));

        const selectedPuMappings = puMappings
            .map((item, idx) => ({ ...item, originalIndex: idx }))
            .filter(item => item.selected);

        return (
            <div className="animated fadeIn">
                <AuthenticationServiceComponent history={this.props.history} />
                <h5 className={this.state.messageColor}>{this.state.message}</h5>
                <Row>
                    <Col sm={12} md={12} style={{ flexBasis: 'auto' }}>
                        <Card style={{ display: this.state.loading ? "none" : "block" }}>
                            <CardBody>
                                <Row className="mb-3">
                                    <Col md="6">
                                        <FormGroup>
                                            <Label>{i18n.t('static.templateProgram.selectTemplate')}<span className="red Reqasterisk">*</span></Label>
                                            <Input
                                                type="select"
                                                bsSize="sm"
                                                value={selectedTemplateId}
                                                invalid={!!errors.selectedTemplateId}
                                                onChange={this.handleTemplateChange}
                                            >
                                                <option value="">{i18n.t('static.common.select')}</option>
                                                {templateList.map((t, i) => (
                                                    <option key={i} value={t.program.id}>
                                                        {safeLabel(t.program.label, lang)} ({t.program.code})
                                                    </option>
                                                ))}
                                            </Input>
                                            <FormFeedback>{errors.selectedTemplateId}</FormFeedback>
                                        </FormGroup>
                                    </Col>
                                </Row>

                                <ProgressBar
                                    percent={progressPer}
                                    filledBackground="linear-gradient(to right, #fefb72, #f0bb31)"
                                    style={{ width: '75%' }}
                                >
                                    {[1, 2, 3, 4].map(stepNum => (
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
                                        {[
                                            i18n.t('static.templateProgram.stepProgramDetails'),
                                            i18n.t('static.templateProgram.stepPlanningUnits'),
                                            i18n.t('static.templateProgram.stepFundingAndBudget'),
                                            i18n.t('static.templateProgram.stepProcurementAgents')
                                        ].map((lbl, idx) => (
                                            <li
                                                key={idx}
                                                style={{
                                                    left: `${(idx / 3) * 100}%`,
                                                    transform: idx === 0
                                                        ? 'translateX(-15%)'
                                                        : idx === 3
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

                                {currentStep === 1 && (
                                    <div>
                                        <Row>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.sourceCountry')}</Label>
                                                    <Input type="text" bsSize="sm" disabled value={sourceCountry.label} />
                                                </FormGroup>
                                            </Col>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.targetCountry')}<span className="red Reqasterisk">*</span></Label>
                                                    <Input
                                                        type="select"
                                                        bsSize="sm"
                                                        value={targetCountryId}
                                                        invalid={!!errors.targetCountryId}
                                                        onChange={this.handleTargetCountryChange}
                                                    >
                                                        <option value="">{i18n.t('static.common.select')}</option>
                                                        {countryList.map((c, i) => (
                                                            <option key={i} value={c.id}>{safeLabel(c.label, lang)}</option>
                                                        ))}
                                                    </Input>
                                                    <FormFeedback>{errors.targetCountryId}</FormFeedback>
                                                </FormGroup>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.sourceTechnicalArea')}</Label>
                                                    <Input type="text" bsSize="sm" disabled value={sourceHealthAreaLabel} />
                                                </FormGroup>
                                            </Col>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.targetTechnicalArea')}<span className="red Reqasterisk">*</span></Label>
                                                    <Select
                                                        multi={true}
                                                        options={healthAreaSelectOptions}
                                                        value={targetHealthAreas}
                                                        onChange={this.handleTargetHealthAreaChange}
                                                    />
                                                    {errors.targetHealthAreas && <div className="red" style={{ fontSize: '80%' }}>{errors.targetHealthAreas}</div>}
                                                </FormGroup>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.sourceOrganisation')}</Label>
                                                    <Input type="text" bsSize="sm" disabled value={sourceOrganisation.label} />
                                                </FormGroup>
                                            </Col>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.targetOrganisations')}<span className="red Reqasterisk">*</span></Label>
                                                    <Select
                                                        multi={true}
                                                        options={orgSelectOptions}
                                                        value={targetOrganisations}
                                                        onChange={this.handleTargetOrganisationsChange}
                                                    />
                                                    {errors.targetOrganisations && <div className="red" style={{ fontSize: '80%' }}>{errors.targetOrganisations}</div>}
                                                </FormGroup>
                                            </Col>
                                        </Row>

                                        <Row>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.expiryDate')}<span className="red Reqasterisk">*</span></Label>
                                                    <Input
                                                        type="date"
                                                        bsSize="sm"
                                                        value={expiryDate}
                                                        invalid={!!errors.expiryDate}
                                                        onChange={(e) => this.setState({ expiryDate: e.target.value })}
                                                    />
                                                    <FormFeedback>{errors.expiryDate}</FormFeedback>
                                                </FormGroup>
                                            </Col>
                                        </Row>

                                        {generatedPrograms.length > 0 && (
                                            <div className="mt-3">
                                                <Label><strong>{i18n.t('static.templateProgram.generatedProgramsPreview')}</strong></Label>
                                                {errors.programCode && <div className="red mb-2">{errors.programCode}</div>}
                                                <div className="consumptionDataEntryTable">
                                                    <div id="generatedProgramsTableDiv"></div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {currentStep === 2 && (
                                    <div>
                                        {errors.puMappings && <div className="red mb-2">{errors.puMappings}</div>}
                                        <div className="consumptionDataEntryTable">
                                            <div id="puMappingsTableDiv"></div>
                                        </div>
                                    </div>
                                )}

                                {currentStep === 3 && (
                                    <div>
                                        {errors.fundingAndBudget && <div className="red mb-2">{errors.fundingAndBudget}</div>}
                                        <div className="consumptionDataEntryTable">
                                            <div id="fundingBudgetTableDiv"></div>
                                        </div>
                                    </div>
                                )}

                                {currentStep === 4 && (
                                    <div>
                                        <Row>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.sourceProcurementAgents')}</Label>
                                                    <Select
                                                        multi={true}
                                                        disabled={true}
                                                        options={paSelectOptions}
                                                        value={sourceProcurementAgents}
                                                    />
                                                </FormGroup>
                                            </Col>
                                            <Col md="6">
                                                <FormGroup>
                                                    <Label>{i18n.t('static.templateProgram.targetProcurementAgents')}<span className="red Reqasterisk">*</span></Label>
                                                    <Select
                                                        multi={true}
                                                        options={paSelectOptions}
                                                        value={targetProcurementAgents}
                                                        onChange={(val) => this.setState({ targetProcurementAgents: val || [] })}
                                                    />
                                                    {errors.targetProcurementAgents && <div className="red" style={{ fontSize: '80%' }}>{errors.targetProcurementAgents}</div>}
                                                </FormGroup>
                                            </Col>
                                        </Row>
                                    </div>
                                )}

                                <div className="d-flex justify-content-between mt-3 pt-2">
                                    <div>
                                        {currentStep > 1 && (
                                            <Button color="info" size="md" className="px-4" type="button" onClick={this.prevStep}>
                                                <i className="fa fa-angle-double-left"></i> {i18n.t('static.common.back')}
                                            </Button>
                                        )}
                                    </div>
                                    <div>
                                        {currentStep < 4 ? (
                                            <Button color="info" size="md" type="button" onClick={this.nextStep}>
                                                {i18n.t('static.common.next')} <i className="fa fa-angle-double-right"></i>
                                            </Button>
                                        ) : (
                                            <Button color="success" size="md" type="button" onClick={this.handleSubmit}>
                                                <i className="fa fa-check"></i> {i18n.t('static.common.submit')}
                                            </Button>
                                        )}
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
