import React, { useState } from 'react';
import { useOutletContext, Navigate } from 'react-router-dom';
import api from '../../services/api';

const initialOfficeForm = {
  officeName: '',
  departmentMinistry: '',
  officeType: '',
  officeDescription: '',
  jurisdiction: '',
  contact: {
    officeAddress: '',
    postalCode: '',
    phoneNumbers: '',
    faxNumber: '',
    officialEmail: '',
    websiteUrl: '',
    socialMediaLinks: {
      twitter: '',
      facebook: '',
    },
  },
  location: {
    state: '',
    district: '',
    mandal: '',
    village: '',
    gpsCoordinates: {
      lat: '',
      lng: '',
    },
    googleMapsLocation: '',
  },
  timings: {
    workingHours: '09:00 AM - 05:00 PM',
    lunchBreakTiming: '01:00 PM - 02:00 PM',
    weeklyHolidays: 'Sunday, Second Saturday',
    publicHolidaysInfo: '',
  },
};

const InfrastructurePage = () => {
  const { isSuperAdmin, fetchOffices, status, setStatus } = useOutletContext();

  const [officeForm, setOfficeForm] = useState(initialOfficeForm);

  if (!isSuperAdmin) {
    return <Navigate to="/admin/officers" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setOfficeForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleNestedChange = (section, field, value) => {
    setOfficeForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleDeepNestedChange = (section, subSection, field, value) => {
    setOfficeForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [subSection]: {
          ...prev[section][subSection],
          [field]: value,
        },
      },
    }));
  };

  const handleCreateOffice = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: null, success: null });

    try {
      const payload = {
        officeName: officeForm.officeName.trim(),
        departmentMinistry: officeForm.departmentMinistry.trim(),
        officeType: officeForm.officeType.trim(),
        officeDescription: officeForm.officeDescription.trim(),
        jurisdiction: officeForm.jurisdiction.trim(),
        contact: {
          officeAddress: officeForm.contact.officeAddress.trim(),
          postalCode: officeForm.contact.postalCode.trim(),
          phoneNumbers: officeForm.contact.phoneNumbers
            ? officeForm.contact.phoneNumbers
                .split(',')
                .map((num) => num.trim())
                .filter(Boolean)
            : [],
          faxNumber: officeForm.contact.faxNumber.trim(),
          officialEmail: officeForm.contact.officialEmail.trim(),
          websiteUrl: officeForm.contact.websiteUrl.trim(),
          socialMediaLinks: {
            twitter: officeForm.contact.socialMediaLinks.twitter.trim(),
            facebook: officeForm.contact.socialMediaLinks.facebook.trim(),
          },
        },
        location: {
          state: officeForm.location.state.trim(),
          district: officeForm.location.district.trim(),
          mandal: officeForm.location.mandal.trim(),
          village: officeForm.location.village.trim(),
          gpsCoordinates: {
            lat:
              officeForm.location.gpsCoordinates.lat !== ''
                ? Number(officeForm.location.gpsCoordinates.lat)
                : '',
            lng:
              officeForm.location.gpsCoordinates.lng !== ''
                ? Number(officeForm.location.gpsCoordinates.lng)
                : '',
          },
          googleMapsLocation: officeForm.location.googleMapsLocation.trim(),
        },
        timings: {
          workingHours: officeForm.timings.workingHours.trim(),
          lunchBreakTiming: officeForm.timings.lunchBreakTiming.trim(),
          weeklyHolidays: officeForm.timings.weeklyHolidays
            ? officeForm.timings.weeklyHolidays
                .split(',')
                .map((day) => day.trim())
                .filter(Boolean)
            : [],
          publicHolidaysInfo: officeForm.timings.publicHolidaysInfo.trim(),
        },
      };

      if (
        payload.location.gpsCoordinates.lat === '' &&
        payload.location.gpsCoordinates.lng === ''
      ) {
        delete payload.location.gpsCoordinates;
      }

      await api.post('/admin/offices', payload);

      setStatus({
        loading: false,
        error: null,
        success: `Success! ${payload.officeName} has been added to the database.`,
      });

      setOfficeForm(initialOfficeForm);
      fetchOffices();
    } catch (err) {
      const errorMessage =
        err.response?.data?.message ||
        Object.values(err.response?.data?.errors || {}).join(', ') ||
        'Failed to create office.';

      setStatus({
        loading: false,
        success: null,
        error: errorMessage,
      });
    }
  };

  return (
    <div>
      <div className="mb-8 border-b border-white/40 pb-4">
        <h2 className="text-3xl font-extrabold text-slate-800">
          Add Government Office
        </h2>
        <p className="text-slate-600 mt-2 font-medium">
          Create a new physical government office with full location, contact,
          and timing details.
        </p>
      </div>

      <form onSubmit={handleCreateOffice} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Office Name
            </label>
            <input
              type="text"
              name="officeName"
              required
              value={officeForm.officeName}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="e.g. Mandal Revenue Office"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Department / Ministry
            </label>
            <input
              type="text"
              name="departmentMinistry"
              required
              value={officeForm.departmentMinistry}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="e.g. Revenue Department"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Office Type
            </label>
            <input
              type="text"
              name="officeType"
              required
              value={officeForm.officeType}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="e.g. Revenue, Police, Municipal"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
              Jurisdiction
            </label>
            <input
              type="text"
              name="jurisdiction"
              value={officeForm.jurisdiction}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              placeholder="e.g. Manikonda Zone"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
            Office Description
          </label>
          <textarea
            name="officeDescription"
            rows="3"
            value={officeForm.officeDescription}
            onChange={handleChange}
            className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner resize-none"
            placeholder="Short description about the office and its services"
          />
        </div>

        <div className="border border-white/50 rounded-2xl p-6 bg-white/20">
          <h3 className="text-xl font-bold text-slate-800 mb-4">Contact Details</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Office Address
              </label>
              <textarea
                required
                rows="3"
                value={officeForm.contact.officeAddress}
                onChange={(e) =>
                  handleNestedChange('contact', 'officeAddress', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner resize-none"
                placeholder="Full office address"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Postal Code
              </label>
              <input
                type="text"
                required
                value={officeForm.contact.postalCode}
                onChange={(e) =>
                  handleNestedChange('contact', 'postalCode', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="e.g. 500001"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Phone Numbers
              </label>
              <input
                type="text"
                value={officeForm.contact.phoneNumbers}
                onChange={(e) =>
                  handleNestedChange('contact', 'phoneNumbers', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="9876543210, 9123456780"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Fax Number
              </label>
              <input
                type="text"
                value={officeForm.contact.faxNumber}
                onChange={(e) =>
                  handleNestedChange('contact', 'faxNumber', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="Optional fax number"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Official Email
              </label>
              <input
                type="email"
                value={officeForm.contact.officialEmail}
                onChange={(e) =>
                  handleNestedChange('contact', 'officialEmail', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="office@gov.in"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Website URL
              </label>
              <input
                type="text"
                value={officeForm.contact.websiteUrl}
                onChange={(e) =>
                  handleNestedChange('contact', 'websiteUrl', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="https://example.gov.in"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Twitter Link
              </label>
              <input
                type="text"
                value={officeForm.contact.socialMediaLinks.twitter}
                onChange={(e) =>
                  handleDeepNestedChange(
                    'contact',
                    'socialMediaLinks',
                    'twitter',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="https://twitter.com/office"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Facebook Link
              </label>
              <input
                type="text"
                value={officeForm.contact.socialMediaLinks.facebook}
                onChange={(e) =>
                  handleDeepNestedChange(
                    'contact',
                    'socialMediaLinks',
                    'facebook',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="https://facebook.com/office"
              />
            </div>
          </div>
        </div>

        <div className="border border-white/50 rounded-2xl p-6 bg-white/20">
          <h3 className="text-xl font-bold text-slate-800 mb-4">Location Details</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                State
              </label>
              <input
                type="text"
                required
                value={officeForm.location.state}
                onChange={(e) =>
                  handleNestedChange('location', 'state', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="e.g. Telangana"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                District
              </label>
              <input
                type="text"
                required
                value={officeForm.location.district}
                onChange={(e) =>
                  handleNestedChange('location', 'district', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="e.g. Hyderabad"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Mandal
              </label>
              <input
                type="text"
                required
                value={officeForm.location.mandal}
                onChange={(e) =>
                  handleNestedChange('location', 'mandal', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="Mandal name"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Village
              </label>
              <input
                type="text"
                required
                value={officeForm.location.village}
                onChange={(e) =>
                  handleNestedChange('location', 'village', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="Village name"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Latitude
              </label>
              <input
                type="number"
                step="any"
                value={officeForm.location.gpsCoordinates.lat}
                onChange={(e) =>
                  handleDeepNestedChange(
                    'location',
                    'gpsCoordinates',
                    'lat',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="e.g. 17.3850"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Longitude
              </label>
              <input
                type="number"
                step="any"
                value={officeForm.location.gpsCoordinates.lng}
                onChange={(e) =>
                  handleDeepNestedChange(
                    'location',
                    'gpsCoordinates',
                    'lng',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="e.g. 78.4867"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Google Maps Link
              </label>
              <input
                type="text"
                value={officeForm.location.googleMapsLocation}
                onChange={(e) =>
                  handleNestedChange(
                    'location',
                    'googleMapsLocation',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="https://maps.google.com/..."
              />
            </div>
          </div>
        </div>

        <div className="border border-white/50 rounded-2xl p-6 bg-white/20">
          <h3 className="text-xl font-bold text-slate-800 mb-4">Office Timings</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Working Hours
              </label>
              <input
                type="text"
                value={officeForm.timings.workingHours}
                onChange={(e) =>
                  handleNestedChange('timings', 'workingHours', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Lunch Break Timing
              </label>
              <input
                type="text"
                value={officeForm.timings.lunchBreakTiming}
                onChange={(e) =>
                  handleNestedChange(
                    'timings',
                    'lunchBreakTiming',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Weekly Holidays
              </label>
              <input
                type="text"
                value={officeForm.timings.weeklyHolidays}
                onChange={(e) =>
                  handleNestedChange('timings', 'weeklyHolidays', e.target.value)
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="Sunday, Second Saturday"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2 ml-1">
                Public Holidays Info
              </label>
              <input
                type="text"
                value={officeForm.timings.publicHolidaysInfo}
                onChange={(e) =>
                  handleNestedChange(
                    'timings',
                    'publicHolidaysInfo',
                    e.target.value
                  )
                }
                className="w-full px-4 py-3 bg-white/50 border border-white/40 rounded-xl focus:ring-2 focus:ring-indigo-400 outline-none shadow-inner"
                placeholder="Closed on national public holidays"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={status.loading}
            className={`w-full py-4 px-4 text-white font-bold rounded-xl shadow-md transition-all ${
              status.loading
                ? 'bg-indigo-400 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-lg'
            }`}
          >
            {status.loading ? 'Saving to Database...' : 'Build Infrastructure'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InfrastructurePage;