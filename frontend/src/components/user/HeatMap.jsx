import React, { useEffect, useMemo, useState } from "react";
import HeatMap from "@uiw/react-heat-map";
import api from "../../api";

export default function HeatMapProfile() {
  const [activities, setActivities] = useState([]);
  const userId = localStorage.getItem("userId");
  useEffect(() => { api.get(`/user/${userId}/activity`).then(({ data }) => setActivities(data)).catch(() => setActivities([])); }, [userId]);
  const values = useMemo(() => Object.values(activities.reduce((all, item) => { const day = new Date(item.createdAt).toISOString().slice(0, 10); all[day] = { date: day, count: (all[day]?.count || 0) + 1 }; return all; }, {})), [activities]);
  return <section className="contributions"><h3>{activities.length} contribution{activities.length === 1 ? "" : "s"} in the last year</h3><div className="heatmap-scroll"><HeatMap style={{ color: "#c9d1d9", fontSize: 12 }} value={values} startDate={new Date(new Date().setFullYear(new Date().getFullYear() - 1))} rectSize={12} space={3} panelColors={{ 0: "#161b22", 1: "#0e4429", 2: "#006d32", 3: "#26a641", 4: "#39d353" }} /></div></section>;
}
