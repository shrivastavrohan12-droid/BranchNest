import { useEffect, useMemo, useState } from "react";
import HeatMap from "@uiw/react-heat-map";
import { useAuth } from "../../auth/useAuth";
import api from "../../api";

function formatLocalDate(dateInput) {
  const date = new Date(dateInput);
  return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
}

export default function HeatMapProfile({ refreshKey = 0 }) {
  const [activities, setActivities] = useState([]);
  const { currentUser } = useAuth();
  const userId = currentUser || localStorage.getItem("userId");

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    api
      .get(`/user/${userId}/activity`)
      .then(({ data }) => {
        if (!cancelled) setActivities(data || []);
      })
      .catch(() => {
        if (!cancelled) setActivities([]);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, refreshKey]);

  const values = useMemo(() => {
    const countsByDay = activities.reduce((all, item) => {
      const day = formatLocalDate(item.createdAt);
      all[day] = {
        date: day,
        count: (all[day]?.count || 0) + 1,
      };
      return all;
    }, {});
    return Object.values(countsByDay);
  }, [activities]);

  const { startDate, endDate } = useMemo(() => {
    const end = new Date();
    const start = new Date();
    start.setFullYear(end.getFullYear() - 1);
    return { startDate: start, endDate: end };
  }, []);

  return (
    <section className="contributions">
      <h3>
        {activities.length} contribution{activities.length === 1 ? "" : "s"} in the last year
      </h3>
      <div className="heatmap-scroll">
        <HeatMap
          style={{ color: "#c9d1d9", fontSize: 12 }}
          value={values}
          startDate={startDate}
          endDate={endDate}
          rectSize={12}
          space={3}
          panelColors={{
            0: "#161b22",
            2: "#0e4429",
            4: "#006d32",
            8: "#26a641",
            12: "#39d353",
          }}
          legendRender={({ key, ...props }) => <rect key={key} {...props} />}
          rectRender={(props, data) => (
            <rect {...props}>
              <title>
                {data.count || 0} contribution{data.count === 1 ? "" : "s"} on {data.date}
              </title>
            </rect>
          )}
        />
      </div>
    </section>
  );
}
