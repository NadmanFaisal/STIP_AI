from django.shortcuts import render
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import MLModel, MLModelVersion
from .serializers import MLModelSerializer, MLModelVersionSerializer
from .ml.training_wrapper import train_models_for_name


"""
Controller for ML models.

This uses Django's REST Framework where:-

GET /api/models/ → MLModelViewSet.list
POST /api/models/ → MLModelViewSet.create
GET /api/models/{pk}/ → MLModelViewSet.retrieve
PUT /api/models/{pk}/ → MLModelViewSet.update
PATCH /api/models/{pk}/ → MLModelViewSet.partial_update
DELETE /api/models/{pk}/ → MLModelViewSet.destroy

"""


class MLModelViewSet(viewsets.ModelViewSet):
    queryset = MLModel.objects.all().order_by("id")
    serializer_class = MLModelSerializer

    """
    Create a new model alongside training a new version
    POST /api/models
    """

    # Accept any number of arguments, arbritary keyword arguments
    def create(self, request, *args, **kwargs):

        # set name
        name = request.data.get("name")

        # error handling
        if not name:
            return Response({"detail": "Name is required"}, status=400)
        
        if MLModel.objects.filter(name=name).exists():
            return Response({"detail": "Model with this name already exists"}, status=400)
        
        # create a model
        ml_model = MLModel.objects.create(name=name)

        # creation version model in training
        version_num = 1
        version_obj = MLModelVersion.objects.create(
            model = ml_model,
            version = version_num,
            regression_path = "",
            classification_path = "",
            status = "training",
        )

        try:
            # train the model
            result = train_models_for_name(ml_model.name, version_num)

            # fill in the results
            version_obj.regression_path = result["regression_path"]
            version_obj.classification_path = result["classification_path"]
            version_obj.metrics = result["metrics"]
            # passed the training
            version_obj.status = "ready"
        
            # save to db
            version_obj.save()

        except Exception as e:
            # failed the training
            version_obj.status = "failed"
            version_obj.save()
            return Response(
                {"detail": f"Training failed: {e}"},
                status = status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        
        # Send back the created model
        serializer = self.get_serializer(ml_model)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


    """
    Get all trained versions of this model
    Route: GET /api/models/{id}/versions/
    
    """
    @action(detail=True, methods=["get"])
    def versions(self, request, pk=None):

        # get the object
        ml_model = self.get_object()
        # and all its models
        versions = ml_model.versions.all()

        # send back to response
        serializer = MLModelVersionSerializer(versions, many=True)
        return Response(serializer.data)

    """
    Delete a model and all its trained versions (Note: joblib files remain)
    Route: DELETE /api/models/{id}/
    """
    def destroy(self, request, *args, **kwargs):
        # get the model
        ml_model = self.get_object()
        name = ml_model.name

        # delete it alongside its versions
        ml_model.delete()
        return Response(
            {"detail": f"Model '{name}' was deleted."},
            status=status.HTTP_204_NO_CONTENT
        )


# TO-DO model statistics