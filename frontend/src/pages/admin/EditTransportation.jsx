import { useParams } from "react-router-dom";

import { updateTransportation } from "../../services/transportationService";
import { TransportationForm, TransportationPage } from "./AddTransportation";
import { TransportationRecord } from "./TransportationDetails";

export default function EditTransportation() {
  const { id } = useParams();

  return (
    <TransportationPage title="Edit Transportation">
      <TransportationRecord id={id}>
        {(transportation) => (
          <TransportationForm key={id} transportation={transportation} onSave={(body) => updateTransportation(id, body)} />
        )}
      </TransportationRecord>
    </TransportationPage>
  );
}
