import { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  User,
  Home,
  Check,
  X,
  Loader,
  Filter,
  Search,
  Link as LinkIcon,
  Send,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { backendurl } from "../config/constants";

// Reusable components
const MeetingLinkEditor = ({ appointment, editingMeetingLink, meetingLink, onEdit, onSave, onCancel, onLinkChange, isMobile = false }) => {
  if (editingMeetingLink === appointment._id) {
    return (
      <div className={`flex items-center ${isMobile ? 'gap-1.5 sm:gap-2' : 'gap-1 sm:gap-2'} flex-wrap`}>
        <input
          type="url"
          value={meetingLink}
          onChange={(e) => onLinkChange(e.target.value)}
          placeholder={isMobile ? "Enter meeting link" : "Enter link"}
          className={`${isMobile ? 'flex-1 px-2 py-1.5' : 'px-2 py-1'} border rounded-lg focus:ring-2 focus:ring-blue-500 text-xs sm:text-sm ${isMobile ? 'min-w-0' : 'flex-1 min-w-[150px]'}`}
        />
        <button
          onClick={onSave}
          className={`${isMobile ? 'p-1.5 sm:p-2' : 'p-1 sm:p-1.5'} bg-blue-500 text-white rounded hover:bg-blue-600 flex-shrink-0`}
          title="Save"
        >
          <Send className={isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} />
        </button>
        <button
          onClick={onCancel}
          className={`${isMobile ? 'p-1.5 sm:p-2' : 'p-1 sm:p-1.5'} bg-gray-500 text-white rounded hover:bg-gray-600 flex-shrink-0`}
          title="Cancel"
        >
          <X className={isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 min-w-0">
      {appointment.meetingLink ? (
        <a
          href={appointment.meetingLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline flex items-center gap-1 text-xs sm:text-sm truncate min-w-0"
          title={appointment.meetingLink}
        >
          <LinkIcon className={`${isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} flex-shrink-0`} />
          <span className="truncate">View Link</span>
        </a>
      ) : (
        <span className="text-gray-500 text-xs sm:text-sm">No link yet</span>
      )}
      {appointment.status === "confirmed" && (
        <button
          onClick={onEdit}
          className="ml-2 text-gray-400 hover:text-gray-600 flex-shrink-0"
          title="Edit link"
        >
          <LinkIcon className={isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} />
        </button>
      )}
    </div>
  );
};

const StatusActions = ({ appointment, onStatusChange, isMobile = false }) => {
  if (appointment.status !== "pending") return null;

  return (
    <div className={`flex items-center ${isMobile ? 'gap-1.5 sm:gap-2' : 'gap-1 sm:gap-2'}`}>
      <button
        onClick={() => onStatusChange(appointment._id, "confirmed")}
        className={`${isMobile ? 'p-1.5 sm:p-2' : 'p-1 sm:p-1.5'} bg-green-500 text-white rounded hover:bg-green-600 transition-colors`}
        title="Confirm"
      >
        <Check className={isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} />
      </button>
      <button
        onClick={() => onStatusChange(appointment._id, "cancelled")}
        className={`${isMobile ? 'p-1.5 sm:p-2' : 'p-1 sm:p-1.5'} bg-red-500 text-white rounded hover:bg-red-600 transition-colors`}
        title="Cancel"
      >
        <X className={isMobile ? 'w-3.5 h-3.5 sm:w-4 sm:h-4' : 'w-3 h-3 sm:w-4 sm:h-4'} />
      </button>
    </div>
  );
};

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingMeetingLink, setEditingMeetingLink] = useState(null);
  const [meetingLink, setMeetingLink] = useState("");

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${backendurl}/api/appointments/all`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });

      if (response.data.success) {
        // Filter out appointments with missing user data
        const validAppointments = response.data.appointments.filter(
          (apt) => apt.userId && apt.propertyId
        );
        setAppointments(validAppointments);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Failed to fetch appointments");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      const response = await axios.put(
        `${backendurl}/api/appointments/status`,
        {
          appointmentId,
          status: newStatus,
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      if (response.data.success) {
        toast.success(`Appointment ${newStatus} successfully`);
        fetchAppointments();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("Error updating appointment:", error);
      toast.error("Failed to update appointment status");
    }
  };

  const handleMeetingLinkUpdate = async (appointmentId) => {
    try {
      if (!meetingLink) {
        toast.error("Please enter a meeting link");
        return;
      }

      const response = await axios.put(
        `${backendurl}/api/appointments/update-meeting`,
        {
          appointmentId,
          meetingLink,
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      if (response.data.success) {
        toast.success("Meeting link sent successfully");
        setEditingMeetingLink(null);
        setMeetingLink("");
        fetchAppointments();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      console.error("Error updating meeting link:", error);
      toast.error("Failed to update meeting link");
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, []);

  const filteredAppointments = appointments.filter((apt) => {
    const matchesSearch =
      searchTerm === "" ||
      apt.propertyId?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.userId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.userId?.email?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesFilter = filter === "all" || apt.status === filter;

    return matchesSearch && matchesFilter;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-20 sm:pt-24 lg:pt-32 flex items-center justify-center px-4">
        <Loader className="w-6 h-6 sm:w-8 sm:h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20 sm:pt-24 lg:pt-32 px-3 sm:px-4 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header and Search Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 sm:mb-8 gap-4">
          <div className="w-full lg:w-auto">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">
              Appointments
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Manage and track property viewing appointments
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <div className="relative w-full sm:w-auto">
              <input
                type="text"
                placeholder="Search appointments..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full sm:w-auto pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
              />
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="text-gray-400 w-4 h-4 sm:w-5 sm:h-5" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="flex-1 sm:flex-none rounded-lg border border-gray-200 px-3 sm:px-4 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="all">All Appointments</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto -mx-3 sm:mx-0">
            <table className="w-full min-w-[800px]">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Property
                  </th>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Client
                  </th>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider min-w-[200px]">
                    Meeting Link
                  </th>
                  <th className="px-3 sm:px-4 lg:px-6 py-2 sm:py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAppointments.map((appointment) => (
                  <motion.tr
                    key={appointment._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="hover:bg-gray-50"
                  >
                    {/* Property Details */}
                    <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                      <div className="flex items-center min-w-0">
                        <Home className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-gray-400 mr-1.5 sm:mr-2 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 text-xs sm:text-sm lg:text-base truncate">
                            {appointment.propertyId.title}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {appointment.propertyId.location}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Client Details */}
                    <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                      <div className="flex items-center min-w-0">
                        <User className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-gray-400 mr-1.5 sm:mr-2 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-gray-900 text-xs sm:text-sm lg:text-base truncate">
                            {appointment.userId?.name || "Unknown"}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {appointment.userId?.email || "Unknown"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Date & Time */}
                    <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                      <div className="flex items-center">
                        <Calendar className="w-3 h-3 sm:w-4 sm:h-4 lg:w-5 lg:h-5 text-gray-400 mr-1.5 sm:mr-2 flex-shrink-0" />
                        <div>
                          <p className="font-medium text-gray-900 text-xs sm:text-sm lg:text-base whitespace-nowrap">
                            {new Date(appointment.date).toLocaleDateString()}
                          </p>
                          <div className="flex items-center text-xs text-gray-500">
                            <Clock className="w-3 h-3 mr-1 flex-shrink-0" />
                            <span className="whitespace-nowrap">{appointment.time}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                      <span
                        className={`px-2 sm:px-2.5 lg:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(
                          appointment.status
                        )}`}
                      >
                        {appointment.status.charAt(0).toUpperCase() +
                          appointment.status.slice(1)}
                      </span>
                    </td>

                    {/* Meeting Link */}
                    <td className="px-4 lg:px-6 py-4 min-w-[200px]">
                      <MeetingLinkEditor
                        appointment={appointment}
                        editingMeetingLink={editingMeetingLink}
                        meetingLink={meetingLink}
                        onEdit={() => {
                          setEditingMeetingLink(appointment._id);
                          setMeetingLink(appointment.meetingLink || "");
                        }}
                        onSave={() => handleMeetingLinkUpdate(appointment._id)}
                        onCancel={() => {
                          setEditingMeetingLink(null);
                          setMeetingLink("");
                        }}
                        onLinkChange={setMeetingLink}
                      />
                    </td>

                    {/* Actions */}
                    <td className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4">
                      <StatusActions
                        appointment={appointment}
                        onStatusChange={handleStatusChange}
                      />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-3 sm:space-y-4">
          {filteredAppointments.map((appointment) => (
            <motion.div
              key={appointment._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow-lg p-3 sm:p-4 space-y-2 sm:space-y-3"
            >
              {/* Property & Client */}
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <Home className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">
                      {appointment.propertyId.title}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {appointment.propertyId.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <User className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">
                      {appointment.userId?.name || "Unknown"}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {appointment.userId?.email || "Unknown"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Date & Time */}
              <div className="flex items-center flex-wrap gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-900">
                    {new Date(appointment.date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-600">{appointment.time}</span>
                </div>
              </div>

              {/* Status & Actions */}
              <div className="flex items-center justify-between pt-2 border-t border-gray-200 gap-2">
                <span
                  className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getStatusColor(
                    appointment.status
                  )}`}
                >
                  {appointment.status.charAt(0).toUpperCase() +
                    appointment.status.slice(1)}
                </span>
                <StatusActions
                  appointment={appointment}
                  onStatusChange={handleStatusChange}
                  isMobile={true}
                />
              </div>

              {/* Meeting Link */}
              {appointment.status === "confirmed" && (
                <div className="pt-2 border-t border-gray-200">
                  <MeetingLinkEditor
                    appointment={appointment}
                    editingMeetingLink={editingMeetingLink}
                    meetingLink={meetingLink}
                    onEdit={() => {
                      setEditingMeetingLink(appointment._id);
                      setMeetingLink(appointment.meetingLink || "");
                    }}
                    onSave={() => handleMeetingLinkUpdate(appointment._id)}
                    onCancel={() => {
                      setEditingMeetingLink(null);
                      setMeetingLink("");
                    }}
                    onLinkChange={setMeetingLink}
                    isMobile={true}
                  />
                </div>
              )}
            </motion.div>
          ))}

        </div>

        {filteredAppointments.length === 0 && (
          <div className="text-center py-6 sm:py-8 text-gray-500 bg-white rounded-lg text-sm sm:text-base">
            No appointments found
          </div>
        )}
      </div>
    </div>
  );
};

export default Appointments;
