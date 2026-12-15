import { Formik } from 'formik';
import React, { Component } from 'react';
import { Button, Card, CardBody, CardFooter, Col, Form, FormFeedback, FormGroup, Input, Label, Row } from 'reactstrap';
import * as Yup from 'yup';
import getLabelText from '../../CommonComponent/getLabelText';
import { API_URL } from '../../Constants';
import RealmService from '../../api/RealmService';
import i18n from '../../i18n';
import AuthenticationServiceComponent from '../Common/AuthenticationServiceComponent';
import { Capitalize, hideSecondComponent } from '../../CommonComponent/JavascriptCommonFunctions';
// Localized entity name
const entityname = i18n.t('static.realm.realm');
/**
 * Defines the validation schema for realm details.
 * @param {Object} values - Form values.
 * @returns {Yup.ObjectSchema} - Validation schema.
 */
const validationSchema = function (values) {
    return Yup.object().shape({
        realmCode: Yup.string()
            .matches(/^\S*$/, i18n.t('static.validNoSpace.string'))
            .required(i18n.t('static.realm.realmCodeText'))
            .max(6, i18n.t('static.realm.realmCodeLength')),
        label: Yup.string()
            .matches(/^\S+(?: \S+)*$/, i18n.t('static.validSpace.string'))
            .required(i18n.t('static.realm.realmNameText')),
        minMosMinGaurdrail: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.realm.minMosMinGaurdrail'))
            .min(0, i18n.t('static.program.validvaluetext')),
        minMosMaxGaurdrail: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.realm.minMosMaxGaurdrail'))
            .min(0, i18n.t('static.program.validvaluetext')),
        maxMosMaxGaurdrail: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.realm.maxMosMaxGaurdrail'))
            .min(0, i18n.t('static.program.validvaluetext')),
        minQplTolerance: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.minQplTolerance'))
            .min(0, i18n.t('static.program.validvaluetext')),
        minQplToleranceCutOff: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.minQplToleranceCutOff'))
            .min(0, i18n.t('static.program.validvaluetext')),
        maxQplTolerance: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.maxQplTolerance'))
            .min(0, i18n.t('static.program.validvaluetext')),
        actualConsumptionMonthsInPast: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionActualConsumption'))
            .min(0, i18n.t('static.program.validvaluetext')),
        forecastConsumptionMonthsInPast: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionForecastConsumption'))
            .min(0, i18n.t('static.program.validvaluetext')),
        inventoryMonthsInPast: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionInventory'))
            .min(0, i18n.t('static.program.validvaluetext')),
        minCountForMode: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.minCountForMode'))
            .min(0, i18n.t('static.program.validvaluetext')),
        minPercForMode: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .required(i18n.t('static.validated.minPercForMode'))
            .min(0, i18n.t('static.program.validvaluetext')),
        noOfMonthsInFutureForTopDashboard: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .min(0, i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionNoOfMonthsInFutureForTopDashboard')),
        noOfMonthsInPastForBottomDashboard: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .min(0, i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionNoOfMonthsInPastForBottomDashboard')),
        noOfMonthsInPastForTopDashboard: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .min(0, i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionNoOfMonthsInPastForTopDashboard')),
        noOfMonthsInFutureForBottomDashboard: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .min(0, i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .required(i18n.t('static.validated.restrictionNoOfMonthsInFutureForBottomDashboard')),
        supplyPlanScoreThresholdPerc: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .required(i18n.t('static.validated.minPercForMode'))
            .min(0, i18n.t('static.program.validvaluetext')),
        noOfDaysForInactivityReminder: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .min(1, i18n.t('static.program.validvaluetext'))
            .required(i18n.t('static.realm.noOfDaysForInactivityReminderText')),
        noOfDaysToLockUser: Yup.number()
            .typeError(i18n.t('static.procurementUnit.validNumberText'))
            .positive(i18n.t('static.realm.negativeNumberNotAllowed'))
            .integer(i18n.t('static.realm.decimalNotAllow'))
            .min(1, i18n.t('static.program.validvaluetext'))
            .required(i18n.t('static.realm.noOfDaysToLockUserText'))
            .test('greater-than-reminder', i18n.t('static.realm.lockDaysMustBeGreaterThanReminder'), function(val) { return !val || !this.parent.noOfDaysForInactivityReminder || val > this.parent.noOfDaysForInactivityReminder; }),
    })
}
/**
 * Component for editing realm details.
 */
export default class UpdateDataSourceComponent extends Component {
    constructor(props) {
        super(props);
        this.state = {
            loading: true,
            realm: {
                realmCode: '',
                label: {
                    label_en: '',
                    label_sp: '',
                    label_pr: '',
                    label_fr: ''
                },
                defaultRealm: '',
                minMosMinGaurdrail: '',
                minMosMaxGaurdrail: '',
                maxMosMaxGaurdrail: '',
                minQplTolerance: '',
                minQplToleranceCutOff: '',
                maxQplTolerance: '',
                actualConsumptionMonthsInPast: '',
                forecastConsumptionMonthsInPast: '',
                inventoryMonthsInPast: '',
                minCountForMode: '',
                minPercForMode: '',
                noOfMonthsInFutureForTopDashboard: '',
                noOfMonthsInPastForBottomDashboard: '',
                noOfMonthsInPastForTopDashboard: '',
                noOfMonthsInFutureForBottomDashboard: '',
                supplyPlanScoreThresholdPerc: '',
                noOfDaysForInactivityReminder: '',
                noOfDaysToLockUser: '',
            },
            lang: localStorage.getItem('lang'),
            message: '',
            originalNoOfMonthsInFutureForTopDashboard: '',
            originalNoOfMonthsInPastForBottomDashboard: '',
            originalNoOfMonthsInPastForTopDashboard: '',
            originalNoOfMonthsInFutureForBottomDashboard: '',
        }
        this.dataChange = this.dataChange.bind(this);
        this.cancelClicked = this.cancelClicked.bind(this);
        this.resetClicked = this.resetClicked.bind(this);
    }
    /**
     * Handles data change in the form.
     * @param {Event} event - The change event.
     */
    dataChange(event) {
        let { realm } = this.state
        if (event.target.name === "label") {
            realm.label.label_en = event.target.value
        }
        if (event.target.name === "realmCode") {
            realm.realmCode = event.target.value.toUpperCase();
        }
        if (event.target.name === "minMosMinGaurdrail") {
            realm.minMosMinGaurdrail = event.target.value
        }
        if (event.target.name === "minMosMaxGaurdrail") {
            realm.minMosMaxGaurdrail = event.target.value
        }
        if (event.target.name === "maxMosMaxGaurdrail") {
            realm.maxMosMaxGaurdrail = event.target.value
        }
        if (event.target.name === "minQplTolerance") {
            realm.minQplTolerance = event.target.value
        }
        if (event.target.name === "minQplToleranceCutOff") {
            realm.minQplToleranceCutOff = event.target.value
        }
        if (event.target.name === "maxQplTolerance") {
            realm.maxQplTolerance = event.target.value
        }
        if (event.target.name === "actualConsumptionMonthsInPast") {
            realm.actualConsumptionMonthsInPast = event.target.value
        }
        if (event.target.name === "forecastConsumptionMonthsInPast") {
            realm.forecastConsumptionMonthsInPast = event.target.value
        }
        if (event.target.name === "inventoryMonthsInPast") {
            realm.inventoryMonthsInPast = event.target.value
        }
        if (event.target.name === "minCountForMode") {
            realm.minCountForMode = event.target.value
        }
        if (event.target.name === "minPercForMode") {
            realm.minPercForMode = event.target.value
        }
        else if (event.target.name === "defaultRealm") {
            realm.defaultRealm = event.target.id === "active2" ? false : true
        }
        if (event.target.name == "active") {
            realm.active = event.target.id === "active3" ? false : true;
        }
        if (event.target.name === "noOfMonthsInFutureForTopDashboard") {
            realm.noOfMonthsInFutureForTopDashboard = event.target.value
        }
        if (event.target.name === "noOfMonthsInPastForBottomDashboard") {
            realm.noOfMonthsInPastForBottomDashboard = event.target.value
        }
        if (event.target.name === "noOfMonthsInPastForTopDashboard") {
            realm.noOfMonthsInPastForTopDashboard = event.target.value
        }
        if (event.target.name === "noOfMonthsInFutureForBottomDashboard") {
            realm.noOfMonthsInFutureForBottomDashboard = event.target.value
        }
        if (event.target.name === "supplyPlanScoreThresholdPerc") {
            realm.supplyPlanScoreThresholdPerc = event.target.value
        }
        if (event.target.name === "noOfDaysForInactivityReminder") {
            realm.noOfDaysForInactivityReminder = event.target.value
        }
        if (event.target.name === "noOfDaysToLockUser") {
            realm.noOfDaysToLockUser = event.target.value
        }
        this.setState(
            {
                realm
            }
        )
    };
    /**
     * Fetches realm details on component mount.
     */
    componentDidMount(str) {
        RealmService.getRealmById(this.props.match.params.realmId).then(response => {
            if (response.status == 200) {
                response.data.supplyPlanScoreThresholdPerc *= 100;
                this.setState({
                    realm: response.data, loading: false,
                    originalNoOfMonthsInFutureForTopDashboard: response.data.noOfMonthsInFutureForTopDashboard,
                    originalNoOfMonthsInPastForBottomDashboard: response.data.noOfMonthsInPastForBottomDashboard,
                    originalNoOfMonthsInPastForTopDashboard: response.data.noOfMonthsInPastForTopDashboard,
                    originalNoOfMonthsInFutureForBottomDashboard: response.data.noOfMonthsInFutureForBottomDashboard
                });
            }
            else {
                this.setState({
                    message: response.data.messageCode, loading: false
                },
                    () => {
                        hideSecondComponent();
                    })
            }
        })
            .catch(
                error => {
                    if (error.message === "Network Error") {
                        this.setState({
                            message: API_URL.includes("uat") ? i18n.t("static.common.uatNetworkErrorMessage") : (API_URL.includes("demo") ? i18n.t("static.common.demoNetworkErrorMessage") : i18n.t("static.common.prodNetworkErrorMessage")),
                            loading: false
                        });
                    } else {
                        switch (error.response ? error.response.status : "") {
                            case 401:
                                this.props.history.push(`/login/static.message.sessionExpired`)
                                break;
                            case 409:
                                this.setState({
                                    message: i18n.t('static.common.accessDenied'),
                                    loading: false,
                                    color: "#BA0C2F",
                                });
                                break;
                            case 403:
                                this.props.history.push(`/accessDenied`)
                                break;
                            case 500:
                            case 404:
                            case 406:
                                this.setState({
                                    message: error.response.data.messageCode,
                                    loading: false
                                });
                                break;
                            case 412:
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
            );
    }
    /**
     * Redirects to the list realm screen when cancel button is clicked.
     */
    cancelClicked() {
        this.props.history.push(`/realm/listRealm/` + 'red/' + i18n.t('static.message.cancelled', { entityname }))
    }
    /**
     * Renders the realm details form.
     * @returns {JSX.Element} - Realm details form.
     */
    render() {
        return (
            <div className="animated fadeIn">
                <AuthenticationServiceComponent history={this.props.history} />
                <h5 className="red" id="div2">{i18n.t(this.state.message, { entityname })}</h5>
                <Row>
                    <Col sm={12} md={6} style={{ flexBasis: 'auto' }}>
                        <Card>
                            <Formik
                                enableReinitialize={true}
                                initialValues={{
                                    realmCode: this.state.realm.realmCode,
                                    label: getLabelText(this.state.realm.label, this.state.lang),
                                    minMosMinGaurdrail: this.state.realm.minMosMinGaurdrail,
                                    minMosMaxGaurdrail: this.state.realm.minMosMaxGaurdrail,
                                    maxMosMaxGaurdrail: this.state.realm.maxMosMaxGaurdrail,
                                    defaultRealm: this.state.realm.defaultRealm,
                                    minQplTolerance: this.state.realm.minQplTolerance,
                                    minQplToleranceCutOff: this.state.realm.minQplToleranceCutOff,
                                    maxQplTolerance: this.state.realm.maxQplTolerance,
                                    actualConsumptionMonthsInPast: this.state.realm.actualConsumptionMonthsInPast,
                                    forecastConsumptionMonthsInPast: this.state.realm.forecastConsumptionMonthsInPast,
                                    inventoryMonthsInPast: this.state.realm.inventoryMonthsInPast,
                                    minCountForMode: this.state.realm.minCountForMode,
                                    minPercForMode: this.state.realm.minPercForMode,
                                    noOfMonthsInFutureForTopDashboard: this.state.realm.noOfMonthsInFutureForTopDashboard,
                                    noOfMonthsInPastForBottomDashboard: this.state.realm.noOfMonthsInPastForBottomDashboard,
                                    noOfMonthsInPastForTopDashboard: this.state.realm.noOfMonthsInPastForTopDashboard,
                                    noOfMonthsInFutureForBottomDashboard: this.state.realm.noOfMonthsInFutureForBottomDashboard,
                                    supplyPlanScoreThresholdPerc: this.state.realm.supplyPlanScoreThresholdPerc,
                                    noOfDaysForInactivityReminder: this.state.realm.noOfDaysForInactivityReminder,
                                    noOfDaysToLockUser: this.state.realm.noOfDaysToLockUser
                                }}
                                validationSchema={validationSchema}
                                onSubmit={(values, { setSubmitting, setErrors }) => {
                                    if(this.state.originalNoOfMonthsInFutureForBottomDashboard!=this.state.realm.noOfMonthsInFutureForBottomDashboard || this.state.originalNoOfMonthsInPastForBottomDashboard!=this.state.realm.noOfMonthsInPastForBottomDashboard || this.state.originalNoOfMonthsInFutureForTopDashboard!=this.state.realm.noOfMonthsInFutureForTopDashboard || this.state.originalNoOfMonthsInPastForTopDashboard!=this.state.realm.noOfMonthsInPastForTopDashboard){
                                        alert(i18n.t('static.realm.settingChangeWarning'));
                                    }
                                    this.setState({
                                        loading: true
                                    })
                                    var inputJson = this.state.realm;
                                    inputJson.supplyPlanScoreThresholdPerc /= 100;
                                    RealmService.updateRealm(inputJson)
                                        .then(response => {
                                            if (response.status == 200) {
                                                this.props.history.push(`/realm/listRealm/` + 'green/' + i18n.t(response.data.messageCode, { entityname }))
                                            } else {
                                                this.setState({
                                                    message: response.data.messageCode, loading: false
                                                },
                                                    () => {
                                                        hideSecondComponent();
                                                    })
                                            }
                                        })
                                        .catch(
                                            error => {
                                                if (error.message === "Network Error") {
                                                    this.setState({
                                                        message: API_URL.includes("uat") ? i18n.t("static.common.uatNetworkErrorMessage") : (API_URL.includes("demo") ? i18n.t("static.common.demoNetworkErrorMessage") : i18n.t("static.common.prodNetworkErrorMessage")),
                                                        loading: false
                                                    });
                                                } else {
                                                    switch (error.response ? error.response.status : "") {
                                                        case 401:
                                                            this.props.history.push(`/login/static.message.sessionExpired`)
                                                            break;
                                                        case 409:
                                                            this.setState({
                                                                message: i18n.t('static.common.accessDenied'),
                                                                loading: false,
                                                                color: "#BA0C2F",
                                                            });
                                                            break;
                                                        case 403:
                                                            this.props.history.push(`/accessDenied`)
                                                            break;
                                                        case 500:
                                                        case 404:
                                                        case 406:
                                                            this.setState({
                                                                message: error.response.data.messageCode,
                                                                loading: false
                                                            });
                                                            break;
                                                        case 412:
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
                                        );
                                }}
                                render={
                                    ({
                                        values,
                                        errors,
                                        touched,
                                        handleChange,
                                        handleBlur,
                                        handleSubmit,
                                        isSubmitting,
                                        isValid,
                                        setTouched
                                    }) => (
                                        <Form onSubmit={handleSubmit} noValidate name='realmForm' autocomplete="off">
                                            <CardBody style={{ display: this.state.loading ? "none" : "block" }}>
                                                <FormGroup>
                                                    <Label for="label">{i18n.t('static.realm.realmName')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="text"
                                                        name="label"
                                                        id="label"
                                                        bsSize="sm"
                                                        valid={!errors.label}
                                                        invalid={(touched.label && !!errors.label) || !!errors.label}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e); Capitalize(e.target.value) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.label.label_en}
                                                        required />
                                                    <FormFeedback className="red">{errors.label}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="realmCode">{i18n.t('static.realm.realmCode')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="text"
                                                        name="realmCode"
                                                        id="realmCode"
                                                        bsSize="sm"
                                                        valid={!errors.realmCode}
                                                        invalid={(touched.realmCode && !!errors.realmCode) || !!errors.realmCode}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e); }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.realmCode}
                                                        required />
                                                    <FormFeedback className="red">{errors.realmCode}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minMosMinGaurdrail">{i18n.t('static.realm.minMosMinGaurdraillabel')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minMosMinGaurdrail"
                                                        id="minMosMinGaurdrail"
                                                        bsSize="sm"
                                                        valid={!errors.minMosMinGaurdrail && (this.state.realm.minMosMinGaurdrail >= 0)}
                                                        invalid={(touched.minMosMinGaurdrail && !!errors.minMosMinGaurdrail) || (this.state.realm.minMosMinGaurdrail < 0 || !!errors.minMosMinGaurdrail)}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minMosMinGaurdrail}
                                                        required />
                                                    <FormFeedback className="red">{errors.minMosMinGaurdrail}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minMosMaxGaurdrail">{i18n.t('static.realm.minMosMaxGaurdraillabel')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minMosMaxGaurdrail"
                                                        id="minMosMaxGaurdrail"
                                                        bsSize="sm"
                                                        valid={!errors.minMosMaxGaurdrail && (this.state.realm.minMosMaxGaurdrail >= 0)}
                                                        invalid={(touched.minMosMaxGaurdrail && !!errors.minMosMaxGaurdrail) || (this.state.realm.minMosMaxGaurdrail < 0 || !!errors.minMosMaxGaurdrail)}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minMosMaxGaurdrail}
                                                        required />
                                                    <FormFeedback className="red">{errors.minMosMaxGaurdrail}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="maxMosMaxGaurdrail">{i18n.t('static.realm.maxMosMaxGaurdraillabel')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="maxMosMaxGaurdrail"
                                                        id="maxMosMaxGaurdrail"
                                                        bsSize="sm"
                                                        valid={!errors.maxMosMaxGaurdrail && (this.state.realm.maxMosMaxGaurdrail >= 0)}
                                                        invalid={(touched.maxMosMaxGaurdrail && !!errors.maxMosMaxGaurdrail) || (this.state.realm.maxMosMaxGaurdrail < 0 || !!errors.maxMosMaxGaurdrail)}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.maxMosMaxGaurdrail}
                                                        required />
                                                    <FormFeedback className="red">{errors.maxMosMaxGaurdrail}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minQplTolerance">{i18n.t('static.realm.minQplTolerance')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minQplTolerance"
                                                        id="minQplTolerance"
                                                        bsSize="sm"
                                                        valid={!errors.minQplTolerance && this.state.realm.minQplTolerance != ''}
                                                        invalid={touched.minQplTolerance && !!errors.minQplTolerance}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minQplTolerance}
                                                        required />
                                                    <FormFeedback className="red">{errors.minQplTolerance}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minQplToleranceCutOff">{i18n.t('static.realm.minQplToleranceCutOff')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minQplToleranceCutOff"
                                                        id="minQplToleranceCutOff"
                                                        bsSize="sm"
                                                        valid={!errors.minQplToleranceCutOff && this.state.realm.minQplToleranceCutOff != ''}
                                                        invalid={touched.minQplToleranceCutOff && !!errors.minQplToleranceCutOff}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minQplToleranceCutOff}
                                                        required />
                                                    <FormFeedback className="red">{errors.minQplToleranceCutOff}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="maxQplTolerance">{i18n.t('static.realm.maxQplTolerance')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="maxQplTolerance"
                                                        id="maxQplTolerance"
                                                        bsSize="sm"
                                                        valid={!errors.maxQplTolerance && this.state.realm.maxQplTolerance != ''}
                                                        invalid={touched.maxQplTolerance && !!errors.maxQplTolerance}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.maxQplTolerance}
                                                        required />
                                                    <FormFeedback className="red">{errors.maxQplTolerance}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.restrictionActualConsumption')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="actualConsumptionMonthsInPast"
                                                        id="actualConsumptionMonthsInPast"
                                                        bsSize="sm"
                                                        valid={!errors.actualConsumptionMonthsInPast && this.state.realm.actualConsumptionMonthsInPast != ''}
                                                        invalid={touched.actualConsumptionMonthsInPast && !!errors.actualConsumptionMonthsInPast}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.actualConsumptionMonthsInPast}
                                                        required />
                                                    <FormFeedback className="red">{errors.actualConsumptionMonthsInPast}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.restrictionForecastConsumption')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="forecastConsumptionMonthsInPast"
                                                        id="forecastConsumptionMonthsInPast"
                                                        bsSize="sm"
                                                        valid={!errors.forecastConsumptionMonthsInPast && this.state.realm.forecastConsumptionMonthsInPast != ''}
                                                        invalid={touched.forecastConsumptionMonthsInPast && !!errors.forecastConsumptionMonthsInPast}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.forecastConsumptionMonthsInPast}
                                                        required />
                                                    <FormFeedback className="red">{errors.forecastConsumptionMonthsInPast}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.restrictionInventory')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="inventoryMonthsInPast"
                                                        id="inventoryMonthsInPast"
                                                        bsSize="sm"
                                                        valid={!errors.inventoryMonthsInPast && this.state.realm.inventoryMonthsInPast != ''}
                                                        invalid={touched.inventoryMonthsInPast && !!errors.inventoryMonthsInPast}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.inventoryMonthsInPast}
                                                        required />
                                                    <FormFeedback className="red">{errors.inventoryMonthsInPast}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minCountForMode">{i18n.t('static.realm.minCountForMode')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minCountForMode"
                                                        id="minCountForMode"
                                                        bsSize="sm"
                                                        valid={!errors.minCountForMode && this.state.realm.minCountForMode != ''}
                                                        invalid={touched.minCountForMode && !!errors.minCountForMode}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minCountForMode}
                                                        required />
                                                    <FormFeedback className="red">{errors.minCountForMode}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="minPercForMode">{i18n.t('static.realm.minPercForMode')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="minPercForMode"
                                                        id="minPercForMode"
                                                        bsSize="sm"
                                                        valid={!errors.minPercForMode && this.state.realm.minPercForMode != ''}
                                                        invalid={touched.minPercForMode && !!errors.minPercForMode}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.minPercForMode}
                                                        required />
                                                    <FormFeedback className="red">{errors.minPercForMode}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.noOfMonthsInPastForTopDashboard')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="noOfMonthsInPastForTopDashboard"
                                                        id="noOfMonthsInPastForTopDashboard"
                                                        bsSize="sm"
                                                        valid={!errors.noOfMonthsInPastForTopDashboard && this.state.realm.noOfMonthsInPastForTopDashboard != ''}
                                                        invalid={touched.noOfMonthsInPastForTopDashboard && !!errors.noOfMonthsInPastForTopDashboard}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfMonthsInPastForTopDashboard}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfMonthsInPastForTopDashboard}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.noOfMonthsInFutureForTopDashboard')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="noOfMonthsInFutureForTopDashboard"
                                                        id="noOfMonthsInFutureForTopDashboard"
                                                        bsSize="sm"
                                                        valid={!errors.noOfMonthsInFutureForTopDashboard && this.state.realm.noOfMonthsInFutureForTopDashboard != ''}
                                                        invalid={touched.noOfMonthsInFutureForTopDashboard && !!errors.noOfMonthsInFutureForTopDashboard}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfMonthsInFutureForTopDashboard}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfMonthsInFutureForTopDashboard}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.noOfMonthsInPastForBottomDashboard')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="noOfMonthsInPastForBottomDashboard"
                                                        id="noOfMonthsInPastForBottomDashboard"
                                                        bsSize="sm"
                                                        valid={!errors.noOfMonthsInPastForBottomDashboard && this.state.realm.noOfMonthsInPastForBottomDashboard != ''}
                                                        invalid={touched.noOfMonthsInPastForBottomDashboard && !!errors.noOfMonthsInPastForBottomDashboard}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfMonthsInPastForBottomDashboard}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfMonthsInPastForBottomDashboard}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label>{i18n.t('static.realm.noOfMonthsInFutureForBottomDashboard')}<span class="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        name="noOfMonthsInFutureForBottomDashboard"
                                                        id="noOfMonthsInFutureForBottomDashboard"
                                                        bsSize="sm"
                                                        valid={!errors.noOfMonthsInFutureForBottomDashboard && this.state.realm.noOfMonthsInFutureForBottomDashboard != ''}
                                                        invalid={touched.noOfMonthsInFutureForBottomDashboard && !!errors.noOfMonthsInFutureForBottomDashboard}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfMonthsInFutureForBottomDashboard}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfMonthsInFutureForBottomDashboard}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="supplyPlanScoreThresholdPerc">Supply Plan Score Threshold (%)<span className="red Reqasterisk">*</span></Label>
                                                    <Input type="number"
                                                        min="0"
                                                        name="supplyPlanScoreThresholdPerc"
                                                        id="supplyPlanScoreThresholdPerc"
                                                        bsSize="sm"
                                                        valid={!errors.supplyPlanScoreThresholdPerc && this.state.realm.supplyPlanScoreThresholdPerc != ''}
                                                        invalid={touched.supplyPlanScoreThresholdPerc && !!errors.supplyPlanScoreThresholdPerc}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.supplyPlanScoreThresholdPerc}
                                                        required />
                                                    <FormFeedback className="red">{errors.supplyPlanScoreThresholdPerc}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="noOfDaysForInactivityReminder">{i18n.t('static.realm.noOfDaysForInactivityReminder')}<span class="red Reqasterisk">*</span> <i className="fa fa-info-circle icons" title={i18n.t('static.realm.noOfDaysForInactivityReminderTooltip')} aria-hidden="true" style={{ color: '#002f6c', cursor: 'pointer' }}></i></Label>
                                                    <Input type="number"
                                                        min="1"
                                                        name="noOfDaysForInactivityReminder"
                                                        id="noOfDaysForInactivityReminder"
                                                        bsSize="sm"
                                                        valid={!errors.noOfDaysForInactivityReminder && this.state.realm.noOfDaysForInactivityReminder != ''}
                                                        invalid={touched.noOfDaysForInactivityReminder && !!errors.noOfDaysForInactivityReminder}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfDaysForInactivityReminder}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfDaysForInactivityReminder}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label for="noOfDaysToLockUser">{i18n.t('static.realm.noOfDaysToLockUser')}<span class="red Reqasterisk">*</span> <i className="fa fa-info-circle icons" title={i18n.t('static.realm.noOfDaysToLockUserTooltip')} aria-hidden="true" style={{ color: '#002f6c', cursor: 'pointer' }}></i></Label>
                                                    <Input type="number"
                                                        min="1"
                                                        name="noOfDaysToLockUser"
                                                        id="noOfDaysToLockUser"
                                                        bsSize="sm"
                                                        valid={!errors.noOfDaysToLockUser && this.state.realm.noOfDaysToLockUser != ''}
                                                        invalid={touched.noOfDaysToLockUser && !!errors.noOfDaysToLockUser}
                                                        onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        onBlur={handleBlur}
                                                        value={this.state.realm.noOfDaysToLockUser}
                                                        required />
                                                    <FormFeedback className="red">{errors.noOfDaysToLockUser}</FormFeedback>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label className="P-absltRadio">{i18n.t('static.realm.default')}  </Label>
                                                    <FormGroup className='form-check form-check-inline' style={{ paddingLeft: '13%' }}>
                                                        <Input

                                                            className="form-check-input"
                                                            type="radio"
                                                            id="active1"
                                                            name="defaultRealm"
                                                            value={true}
                                                            checked={this.state.realm.defaultRealm === true}
                                                            onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        />
                                                        <Label
                                                            className="form-check-label"
                                                            check htmlFor="inline-radio1">
                                                            {i18n.t('static.realm.yes')}
                                                        </Label>
                                                    </FormGroup>
                                                    <FormGroup check inline>
                                                        <Input
                                                            className="form-check-input"
                                                            type="radio"
                                                            id="active2"
                                                            name="defaultRealm"
                                                            value={false}
                                                            checked={this.state.realm.defaultRealm === false}
                                                            onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        />
                                                        <Label
                                                            className="form-check-label"
                                                            check htmlFor="inline-radio2">
                                                            {i18n.t('static.realm.no')}
                                                        </Label>
                                                    </FormGroup>
                                                </FormGroup>
                                                <FormGroup>
                                                    <Label className="P-absltRadio">{i18n.t('static.common.status')}  </Label>
                                                    <FormGroup check inline>
                                                        <Input

                                                            className="form-check-input"
                                                            type="radio"
                                                            id="active1"
                                                            name="active"
                                                            value={true}
                                                            checked={this.state.realm.active === true}
                                                            onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        />
                                                        <Label
                                                            className="form-check-label"
                                                            check htmlFor="inline-radio1">
                                                            {i18n.t('static.common.active')}
                                                        </Label>
                                                    </FormGroup>
                                                    <FormGroup check inline className="inlineMargin">
                                                        <Input
                                                            className="form-check-input"
                                                            type="radio"
                                                            id="active3"
                                                            name="active"
                                                            value={false}
                                                            checked={this.state.realm.active === false}
                                                            onChange={(e) => { handleChange(e); this.dataChange(e) }}
                                                        />
                                                        <Label
                                                            className="form-check-label"
                                                            check htmlFor="inline-radio2">
                                                            {i18n.t('static.dataentry.inactive')}
                                                        </Label>
                                                    </FormGroup>
                                                </FormGroup>
                                            </CardBody>
                                            <div style={{ display: this.state.loading ? "block" : "none" }}>
                                                <div className="d-flex align-items-center justify-content-center" style={{ height: "500px" }} >
                                                    <div class="align-items-center">
                                                        <div ><h4> <strong>{i18n.t('static.common.loading')}</strong></h4></div>
                                                        <div class="spinner-border blue ml-4" role="status">
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <CardFooter>
                                                <FormGroup>
                                                    <Button type="reset" color="danger" className="mr-1 float-right" size="md" onClick={this.cancelClicked}><i className="fa fa-times"></i>{i18n.t('static.common.cancel')}</Button>
                                                    <Button type="button" size="md" color="warning" className="float-right mr-1 text-white" onClick={this.resetClicked}><i className="fa fa-refresh"></i> {i18n.t('static.common.reset')}</Button>
                                                    <Button type="submit" color="success" className="mr-1 float-right" size="md"><i className="fa fa-check"></i>{i18n.t('static.common.update')}</Button>
                                                    &nbsp;
                                                </FormGroup>
                                            </CardFooter>
                                        </Form>
                                    )} />
                        </Card>
                    </Col>
                </Row>
            </div>
        );
    }
    /**
     * Resets the realm details when reset button is clicked.
     */
    resetClicked() {
        RealmService.getRealmById(this.props.match.params.realmId).then(response => {
            this.setState({
                realm: response.data
            });
        }).catch(
            error => {
                if (error.message === "Network Error") {
                    this.setState({
                        message: API_URL.includes("uat") ? i18n.t("static.common.uatNetworkErrorMessage") : (API_URL.includes("demo") ? i18n.t("static.common.demoNetworkErrorMessage") : i18n.t("static.common.prodNetworkErrorMessage")),
                        loading: false
                    });
                } else {
                    switch (error.response ? error.response.status : "") {
                        case 401:
                            this.props.history.push(`/login/static.message.sessionExpired`)
                            break;
                        case 409:
                            this.setState({
                                message: i18n.t('static.common.accessDenied'),
                                loading: false,
                                color: "#BA0C2F",
                            });
                            break;
                        case 403:
                            this.props.history.push(`/accessDenied`)
                            break;
                        case 500:
                        case 404:
                        case 406:
                            this.setState({
                                message: error.response.data.messageCode,
                                loading: false
                            });
                            break;
                        case 412:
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
        );
    }
}