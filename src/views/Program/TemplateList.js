import jexcel from 'jspreadsheet';
import moment from "moment";
import React, { Component } from "react";
import {
  Card,
  CardBody,
  Col,
  FormGroup,
  Input,
  InputGroup,
  Label
} from "reactstrap";
import "../../../node_modules/jspreadsheet/dist/jspreadsheet.css";
import "../../../node_modules/jsuites/dist/jsuites.css";
import {
  loadedForNonEditableTables,
  onOpenFilter
} from "../../CommonComponent/JExcelCommonFunctions.js";
import { hideFirstComponent, hideSecondComponent } from "../../CommonComponent/JavascriptCommonFunctions";
import getLabelText from "../../CommonComponent/getLabelText";
import {
  API_URL,
  JEXCEL_DATE_FORMAT_SM,
  JEXCEL_PAGINATION_OPTION,
  JEXCEL_PRO_KEY
} from "../../Constants";
import DropdownService from "../../api/DropdownService";
import ProgramService from "../../api/ProgramService";
import i18n from "../../i18n";
import AuthenticationService from "../Common/AuthenticationService.js";
import AuthenticationServiceComponent from "../Common/AuthenticationServiceComponent";

const entityname = i18n.t("static.templateProgram.templateMaster");

/**
 * Component for listing template programs in the Supply Plan (SP) module.
 * Mirrors ProgramList with Country and Status filters, Add Template action,
 * and Use Template action on row selection / context menu.
 */
export default class TemplateList extends Component {
  constructor(props) {
    super(props);
    this.state = {
      templateList: [],
      selTemplate: [],
      countryList: [],
      message: "",
      lang: localStorage.getItem("lang") || "en",
      loading: true
    };
    this.addNewTemplate = this.addNewTemplate.bind(this);
    this.filterData = this.filterData.bind(this);
    this.buildJExcel = this.buildJExcel.bind(this);
    this.dataChange = this.dataChange.bind(this);
  }

  componentWillUnmount() {
    clearTimeout(this.timeout);
  }

  dataChange() {
    localStorage.setItem(
      "SPTemplateCountryId",
      document.getElementById("countryId").value
    );
    localStorage.setItem(
      "SPTemplateSelStatus",
      document.getElementById("active").value
    );
  }

  filterData() {
    let countryId = localStorage.getItem("SPTemplateCountryId")
      ? localStorage.getItem("SPTemplateCountryId")
      : 0;
    let selStatus = localStorage.getItem("SPTemplateSelStatus")
      ? localStorage.getItem("SPTemplateSelStatus")
      : localStorage.getItem("SPTemplateSelStatus") == ""
        ? ""
        : "true";

    let filtered = Array.isArray(this.state.templateList) ? this.state.templateList : [];
    if (countryId != 0) {
      filtered = filtered.filter((c) => c.realmCountry && c.realmCountry.id == countryId);
    }
    if (selStatus !== "") {
      let tempSelStatus = selStatus == "true";
      filtered = filtered.filter((c) => c.active == tempSelStatus);
    }

    this.setState({ selTemplate: filtered }, () => {
      this.buildJExcel();
    });
  }

  buildJExcel() {
    let templateList = this.state.selTemplate;
    if (templateList !== undefined) {
      templateList.sort((a, b) => {
        var itemLabelA = getLabelText(a.program.label, this.state.lang).toUpperCase();
        var itemLabelB = getLabelText(b.program.label, this.state.lang).toUpperCase();
        return itemLabelA > itemLabelB ? 1 : -1;
      });

      let templateArray = [];
      for (var j = 0; j < templateList.length; j++) {
        let row = [];
        row[0] = templateList[j].program.id;
        row[1] = getLabelText(templateList[j].realm.label, this.state.lang);
        row[2] = getLabelText(templateList[j].program.label, this.state.lang);
        row[3] = templateList[j].program.code;
        row[4] = getLabelText(templateList[j].realmCountry.label, this.state.lang);
        row[5] = getLabelText(templateList[j].organisation.label, this.state.lang);
        row[6] = getLabelText(templateList[j].healthAreas.label, this.state.lang);
        row[7] = templateList[j].lastUpdatedBy ? templateList[j].lastUpdatedBy.username : "";
        row[8] = templateList[j].lastUpdatedDate
          ? moment(templateList[j].lastUpdatedDate).format("YYYY-MM-DD")
          : null;
        templateArray.push(row);
      }

      if (this.el) {
        jexcel.destroy(document.getElementById("tableDiv"), true);
      }

      var options = {
        data: templateArray,
        columnDrag: false,
        colWidths: [100, 100, 200, 100, 100, 100, 100, 100, 100],
        colHeaderClasses: ["Reqasterisk"],
        columns: [
          { title: "templateId", type: "hidden" },
          { title: i18n.t("static.program.realm"), type: "text" },
          { title: i18n.t("static.templateProgram.templateName"), type: "text" },
          { title: i18n.t("static.templateProgram.templateCode"), type: "text" },
          { title: i18n.t("static.program.realmcountry"), type: "text" },
          { title: i18n.t("static.program.organisation"), type: "text" },
          { title: i18n.t("static.program.healtharea"), type: "text" },
          { title: i18n.t("static.common.lastModifiedBy"), type: "text" },
          {
            title: i18n.t("static.common.lastModifiedDate"),
            type: "calendar",
            options: { format: JEXCEL_DATE_FORMAT_SM }
          }
        ],
        editable: false,
        onload: loadedForNonEditableTables,
        pagination: localStorage.getItem("sesRecordCount"),
        search: true,
        columnSorting: true,
        wordWrap: true,
        allowInsertColumn: false,
        allowManualInsertColumn: false,
        allowDeleteRow: false,
        onselection: this.selected,
        copyCompatibility: true,
        allowExport: false,
        paginationOptions: JEXCEL_PAGINATION_OPTION,
        position: "top",
        filters: true,
        license: JEXCEL_PRO_KEY,
        onopenfilter: onOpenFilter,
        allowRenameColumn: false,
        contextMenu: function (obj, x, y, e) {
          var items = [];
          if (y != null) {
            items.push({
              title: i18n.t("static.templateProgram.useTemplateProgram"),
              onclick: function () {
                this.props.history.push({
                  pathname: `/program/useTemplateProgram/${this.el.getValueFromCoords(0, y)}`
                });
              }.bind(this)
            });
          }
          return items;
        }.bind(this)
      };

      var elVar = jexcel(document.getElementById("tableDiv"), options);
      this.el = elVar;
      this.setState({ loading: false });
    }
  }

  selected = function (instance, cell, x, y, value, e) {
    if (e.buttons == 1) {
      if ((x == 0 && value != 0) || y == 0) {
        // header or invalid cell
      } else {
        this.props.history.push({
          pathname: `/program/useTemplateProgram/${this.el.getValueFromCoords(0, x)}`
        });
      }
    }
  }.bind(this);

  componentDidMount() {
    hideFirstComponent();
    ProgramService.getTemplateProgramList()
      .then((response) => {
        if (response.status == 200) {
          this.setState(
            {
              templateList: response.data || [],
              selTemplate: response.data || []
            },
            () => {
              this.filterData();
            }
          );
        } else {
          this.setState(
            {
              message: response.data.messageCode,
              loading: false
            },
            () => {
              hideSecondComponent();
            }
          );
        }
      })
      .catch((error) => {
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
            case 409:
              this.setState({
                message: i18n.t("static.common.accessDenied"),
                loading: false,
                color: "#BA0C2F"
              });
              break;
            case 403:
              this.props.history.push(`/accessDenied`);
              break;
            case 500:
            case 404:
            case 406:
            case 412:
              this.setState(
                {
                  message: error.response.data.messageCode,
                  loading: false
                },
                () => {
                  hideSecondComponent();
                }
              );
              break;
            default:
              this.setState(
                {
                  message: "static.unkownError",
                  loading: false
                },
                () => {
                  hideSecondComponent();
                }
              );
              break;
          }
        }
      });

    let realmId = AuthenticationService.getRealmId();
    DropdownService.getRealmCountryDropdownList(realmId)
      .then((response) => {
        if (response.status == 200) {
          var listArray = response.data || [];
          listArray.sort((a, b) => {
            var itemLabelA = getLabelText(a.label, this.state.lang).toUpperCase();
            var itemLabelB = getLabelText(b.label, this.state.lang).toUpperCase();
            return itemLabelA > itemLabelB ? 1 : -1;
          });
          this.setState({
            countryList: listArray,
            loading: false
          });
        } else {
          this.setState({ message: response.data.messageCode, loading: false });
        }
      })
      .catch(() => {
        this.setState({ loading: false });
      });
  }

  addNewTemplate() {
    this.props.history.push({
      pathname: "/program/createTemplateProgram"
    });
  }

  render() {
    jexcel.setDictionary({
      Show: " ",
      entries: " "
    });

    const { countryList } = this.state;
    let countries =
      countryList.length > 0 &&
      countryList.map((item, i) => (
        <option key={i} value={item.id}>
          {getLabelText(item.label, this.state.lang)}
        </option>
      ));

    return (
      <div className="animated">
        <AuthenticationServiceComponent history={this.props.history} />
        <h5 className={this.props.match && this.props.match.params.color ? this.props.match.params.color : ""} id="div1">
          {this.props.match && this.props.match.params.message ? i18n.t(this.props.match.params.message, { entityname }) : ""}
        </h5>
        <h5 className="red" id="div2">
          {i18n.t(this.state.message, { entityname })}
        </h5>
        <Card>
          <div className="Card-header-addicon">
            <div className="card-header-actions">
              <div className="card-header-action">
                <a
                  href="javascript:void(0);"
                  title={i18n.t("static.common.addEntity", { entityname })}
                  onClick={this.addNewTemplate}
                >
                  <i className="fa fa-plus-square"></i>
                </a>
              </div>
            </div>
          </div>
          <CardBody className="pb-lg-0 pt-lg-0">
            <Col md="6 pl-0">
              <div className="d-md-flex Selectdiv2">
                <FormGroup className="tab-ml-1 mt-md-2 mb-md-0 ">
                  <Label htmlFor="countryId">
                    {i18n.t("static.region.country")}
                  </Label>
                  <div className="controls SelectGo">
                    <InputGroup>
                      <Input
                        type="select"
                        name="countryId"
                        id="countryId"
                        bsSize="sm"
                        onChange={() => {
                          this.dataChange();
                          this.filterData();
                        }}
                        value={localStorage.getItem("SPTemplateCountryId") || 0}
                      >
                        <option value="0">{i18n.t("static.common.all")}</option>
                        {countries}
                      </Input>
                    </InputGroup>
                  </div>
                </FormGroup>
                <FormGroup className="tab-ml-1 mt-md-2 mb-md-0 ">
                  <Label htmlFor="active">
                    {i18n.t("static.common.status")}
                  </Label>
                  <div className="controls SelectGo">
                    <InputGroup>
                      <Input
                        type="select"
                        name="active"
                        id="active"
                        bsSize="sm"
                        onChange={() => {
                          this.dataChange();
                          this.filterData();
                        }}
                        value={
                          localStorage.getItem("SPTemplateSelStatus")
                            ? localStorage.getItem("SPTemplateSelStatus")
                            : localStorage.getItem("SPTemplateSelStatus") == ""
                              ? ""
                              : "true"
                        }
                      >
                        <option value="">{i18n.t("static.common.all")}</option>
                        <option value="true">{i18n.t("static.common.active")}</option>
                        <option value="false">{i18n.t("static.dataentry.inactive")}</option>
                      </Input>
                    </InputGroup>
                  </div>
                </FormGroup>
              </div>
            </Col>
            <div className="consumptionDataEntryTable">
              <div
                id="tableDiv"
                className="jexcelremoveReadonlybackground RowClickable"
                style={{ display: this.state.loading ? "none" : "block" }}
              ></div>
            </div>
            <div style={{ display: this.state.loading ? "block" : "none" }}>
              <div
                className="d-flex align-items-center justify-content-center"
                style={{ height: "500px" }}
              >
                <div className="align-items-center">
                  <div>
                    <h4>
                      <strong>{i18n.t("static.loading.loading")}</strong>
                    </h4>
                  </div>
                  <div className="spinner-border blue ml-4" role="status"></div>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }
}
